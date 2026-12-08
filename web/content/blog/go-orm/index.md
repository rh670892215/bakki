---
title: "使用golang实现简单的orm"
date: 2023-09-18
summary: "用 Go 从零实现 ORM 框架 GemmaORM：引擎、会话与对象关系映射的核心实现。"
tags: ["Go", "从零实现", "数据库"]
draft: false
---

## 导语
```
Tell Me and I Forget;
Teach Me and I May Remember; 
Involve Me and I Learn.
                            ——Benjamin Franklin
```
之前只是使用过`gorm`对其底层的实现并不了解，在学习了大佬的[博客](https://geektutu.com/post/geeorm.html)后，为了加深理解，这里进行复现总结，实现一个简单的orm，本文的项目取名`GemmaORM`。
本文完整代码见：[GemmaORM](https://github.com/rh670892215/GemmaORM)
先来看一下GemmaORM的使用：
```go
type User struct {
	Name string `gemmaorm:"PRIMARY KEY"`
	Age  int
}


func main() {
	engine, err := NewEngine("sqlite3", "bank.db")
	if err != nil {
		log.Error(err)
		return
	}
	defer engine.Close()

	s := engine.NewSession()
	s.Model(&User{}).CreateTable()
	s.Insert(&User{"bank", 25})
	var res []User
	s.Where("name = ?", "emma").Find(&res)
	s.Where("name = ?", "bank").Update("age", 26)
	s.Where("name = ?", "bank").Update(map[string]interface{}{"age": 27})
}
```
步骤如下：
1. 新建`engine`，传入数据库类型和名字，建立与DB的连接；
2. 新建`session`，建立一个与DB交互的回话；
3. 建立`session`中表结构与DB的映射关系；（通过传入预先定义好的struct进行解析）
4. 链式调用，与DB中的表进行交互；

`GemmaORM`支持如下几种sql：
- DML（数据定义语言）：select、update、delete、where、limit、order by
- DDL（数据操作语言）：create table、drop table
- DCL（数据控制语言）：begin、commit、rollback

本文目前只作为自己的学习总结，只实现了几种基本的sql语句，复杂的`join`等语句暂未实现。

## 实现
下面来看下`GemmaORM`的实现。
GemmaORM的整体结构如下：
![gemmaorm](./fig-01.webp)
其中，各个模块功能如下：
- engine：`GemmaORM`与用户交互的入口，负责交互前的准备工作和交互后的收尾工作；
- session：实现与数据库的交互，对外暴露DML、DDL、DCL相关接口；
- schema：负责对象和表结构的转换，存储表结构的相关信息；
- dialect：封装各个数据库间的差异部分，如数据类型映射等；
- clause：实现具体的sql子句，如select、where、update、limit等；

结构如下：
```
.
├── GemmaORM_test.go
├── clause
│   ├── clause.go
│   ├── clause_test.go
│   └── generator.go
├── dialect
│   ├── dialect.go
│   └── sqlite3.go
├── engine.go
├── go.mod
├── go.sum
├── log
│   └── log.go
├── schema
│   ├── schema.go
│   └── schema_test.go
└── session
    ├── hook.go
    ├── hook_test.go
    ├── raw.go
    ├── raw_test.go
    ├── record.go
    ├── record_test.go
    ├── table.go
    └── transaction.go
```

下面分模块来进行实现。（本文后续使用的数据库均是sqlite3）

### dialect
golang中的数据类型和sqlite3中的数据类型并不是一一匹配的，因此需要将golang中的数据类型转换成sqlite3中的数据类型，如golang中的int、int8、int16等类型均对应sqlite3中的integer类型。
为了封装各个数据库之间的差异，抽象Dialect接口，不同的数据库实现自己的方法，本文的Dialect接口定义了如下两个方法：
- DataType(value reflect.Value) string
- TableExist(tableName string) (string, []interface{})

DataType：数据类型转换；
TableExist判断表是否存在；

```go
// Dialect 封装底层数据库的差异
type Dialect interface {
	DataType(value reflect.Value) string
	TableExist(tableName string) (string, []interface{})
}

var dialectMap map[string]Dialect
var once sync.Once

// RegisterDialect 注册数据库类型
func RegisterDialect(name string, dialect Dialect) {
	once.Do(func() {
		dialectMap = make(map[string]Dialect)
	})

	dialectMap[name] = dialect
}

// GetDialect 根据数据库类型获取Dialect
func GetDialect(name string) (Dialect, bool) {
	if dialectMap == nil {
		return nil, false
	}

	res, ok := dialectMap[name]
	return res, ok
}
```
定义RegisterDialect方法，用来注册数据库类型，GetDialect用来根据数据库类型获取具体的Dialect；
同时使用单例模式在内存中维护数据库类型和具体Dialect的映射；

对于sqlite3中两种方法的具体实现如下：
```go
// Sqlite3 sqlite3数据库
type Sqlite3 struct{}

func init() {
	RegisterDialect("sqlite3", &Sqlite3{})
}

// DataType 实现DataType接口，golang类型映射成sqlite3中的类型
func (s *Sqlite3) DataType(value reflect.Value) string {
	switch value.Kind() {
	case reflect.Bool:
		return "bool"
	case reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32,
		reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uintptr:
		return "integer"
	case reflect.Int64, reflect.Uint64:
		return "bigint"
	case reflect.Float32, reflect.Float64:
		return "real"
	case reflect.String:
		return "text"
	case reflect.Array, reflect.Slice:
		return "blob"
	case reflect.Struct:
		if _, ok := value.Interface().(time.Time); ok {
			return "datetime"
		}
	default:
	}
	return ""
}

// TableExist 输出判断表是否存在的sql
func (s *Sqlite3) TableExist(tableName string) (string, []interface{}) {
	vars := []interface{}{tableName}
	return "SELECT name FROM sqlite_master WHERE type='table' and name = ?", vars
}
```

后续若需要添加不同的功能可以在Dialect接口中直接进行添加。
### schema
这部分需要建立对象和表的转换，对于一张表，需要关注以下信息：
1. 表名；
2. 字段名、字段类型；
3. 字段约束；

字段定义如下：
```go
// Field 表结构字段定义
type Field struct {
	Type string
	Name string
	Tag  string
}
```
表定义如下：
```go
// Schema 表结构
type Schema struct {
	Model      interface{}
	Name       string
	Fields     []*Field
	FiledMap   map[string]*Field
	FieldNames []string
}
```

```go
// Parse 根据model解析表结构
func Parse(model interface{}, dialect dialect.Dialect) *Schema {
	modelType := reflect.Indirect(reflect.ValueOf(model)).Type()
	schema := &Schema{
		Model:    model,
		Name:     modelType.Name(),
		FiledMap: make(map[string]*Field),
	}

	for i := 0; i < modelType.NumField(); i++ {
		// 若字段是匿名字段或不可导出，则不进行解析
		if modelType.Field(i).Anonymous || !modelType.Field(i).IsExported() {
			continue
		}
		filedName := modelType.Field(i).Name
		filedType := modelType.Field(i).Type
		fieldTag := modelType.Field(i).Tag.Get("gemmaorm")

		field := &Field{
			Name: filedName,
			Type: dialect.DataType(reflect.New(filedType)),
			Tag:  fieldTag,
		}
		schema.FiledMap[filedName] = field
		schema.Fields = append(schema.Fields, field)
		schema.FieldNames = append(schema.FieldNames, filedName)
	}

	return schema
}

// GetFieldByName 根据字段名获取field
func (s *Schema) GetFieldByName(name string) *Field {
	return s.FiledMap[name]
}

// RecordValues 将dest中各字段的值打平，如User{"bank",25} -> []interface{}{"bank",25}
func (s *Schema) RecordValues(dest interface{}) []interface{} {
	value := reflect.Indirect(reflect.ValueOf(dest))
	var res []interface{}
	for _, field := range s.Fields {
		res = append(res, value.FieldByName(field.Name).Interface())
	}
	return res
}
```
首先，我们需要将结构体解析成`Schema`，也就是`Parse`函数：
入参接收任意类型的struct，即用interface{}承接，同时需要传入屏蔽底层数据库差异的`Dialect`接口；
这里的核心就是通过reflect机制，首先通过`reflect.Indirect(reflect.ValueOf(model)).Type()`获取`model`类型，接着逐个遍历字段，进行解析，同时屏蔽掉不可导出字段和匿名字段，最后填充`Schema`。

由于希望支持通过传入对象进行`insert`，为了适配后面insert的sql方法需要将结构体的字段打平，输出slice，对这部分不理解的同学可以阅读完后面具体的sql方法后再来看这里。注意这里输出slice的字段顺序要与解析后的表结构`Schema`中存储的Field顺序一致。（需要保证column name和value匹配）
 
### clause
sql语句一般由很多个子句(clause)构成，这部分我们将sql语句拆分成多个子句，用来支撑上层调用的语句组合。
#### 对外暴露接口
将sql语句拆分成如下子句：
- INSERT
- DELETE
- UPDATE
- SELECT
- WHERE
- LIMIT
- ORDER
- VALUE
- COUNT

```go
// AtomType sql拆分后的子句类型
type AtomType int

const (
	INSERT = iota
	DELETE
	UPDATE
	SELECT
	WHERE
	LIMIT
	ORDER
	VALUE
	COUNT
)

// Clause sql子句
type Clause struct {
	sql     map[AtomType]string
	sqlVars map[AtomType][]interface{}
}

func (c *Clause) Set(typ AtomType, vars ...interface{}) {
	if c.sqlVars == nil || c.sql == nil {
		c.sql = make(map[AtomType]string)
		c.sqlVars = make(map[AtomType][]interface{})
	}
	sql, sqlVars := generatorMap[typ](vars...)
	c.sql[typ] = sql
	c.sqlVars[typ] = sqlVars
}

func (c *Clause) Build(names ...AtomType) (string, []interface{}) {
	var resSqlVars []interface{}
	var sqlArr []string

	for _, name := range names {
		if _, ok := c.sql[name]; !ok {
			continue
		}
		sql := c.sql[name]
		sqlVars := c.sqlVars[name]
		sqlArr = append(sqlArr, sql)
		resSqlVars = append(resSqlVars, sqlVars...)
	}

	resSql := strings.Join(sqlArr, " ")
	return resSql, resSqlVars
}
```
Clause中有两个字段：
- sql：不同类型子句的sql语句；
- sqlVars：不同类型子句的参数；

如：
```sql
select * from user where name = "bank" order by age limit 1；

「select * from user」 「where name = "bank"」 「order by age」 「limit 1」；
```
按如上方式进行拆分后clause赋值如下：
- sql：
  - select : select * from user
  - where : where name = ?
  - order : order by age
  - limit : limit ?
- sqlVars
  - where : "bank"
  - limit : 1

对外暴露`Set`和`Build`接口：
- Set：根据上面拆分的结果对不同的子句进行赋值；
- Build：按照指定顺序重新组合sql子句，拼出sql语句及需要传入的变量；

#### 内部逻辑实现
有了整体的框架，下面填充不同子句的逻辑，不同子句的函数签名统一如下：
```go
type generator func(...interface{}) (string, []interface{})
```
传入可变长度参数，输出sql子句及对应的变量。
下面逐个来讨论子句的实现。
##### select
```sql
selet * from table_name
```
```go
// select子句，input : tableName,[]sting{col1,col2...}
func _select(values ...interface{}) (string, []interface{}) {
	tableName := values[0]
	params := strings.Join(values[1].([]string), ",")
	return fmt.Sprintf("select %s from %s", params, tableName), []interface{}{}
}
```
定义select子句方法传入两个参数：
1. 表名 ➡️ string
2. 查询字段名 ➡️ []string

解析传入参数，拼接string，输出，逻辑比较简单不再赘述。

##### update
```sql
update user set name = "bank",age = 25
```
```go
// 更改记录，input : tableName map[string]interface{}{colName:colValue}
func _update(values ...interface{}) (string, []interface{}) {
	tableName := values[0]
	tableValue := values[1].(map[string]interface{})
	var valueSlice []string
	var vars []interface{}

	for k, v := range tableValue {
		valueSlice = append(valueSlice, fmt.Sprintf("%s = ?", k))
		vars = append(vars, v)
	}
	valueSliceStr := strings.Join(valueSlice, ",")
	sql := fmt.Sprintf("update %s set %s", tableName, valueSliceStr)
	return sql, vars
}
```
update子句方法传入两个参数：
1. 表名 ➡️ string
2. 更新字段名&值 ➡️ map[string]interface{}

从输入参数中解析出表名和更新的字段，然后遍历需要更新的字段map，将`key`即列名拼接上`?`填入`sql`，将`value`即列值填入返回的参数列表。
返回如下：
```sql
update user set name = ?,age = ?
"bank",25
```

##### insert
```sql
insert into user (name,age) values ("bank",25)
```
```go
// 插入记录(单条),input : tableName,[]string{"name","age"}
func _insert(values ...interface{}) (string, []interface{}) {
	// insert into user (name,age)
	tableName := values[0]
	args := strings.Join(values[1].([]string), ",")
	return fmt.Sprintf("insert into %s (%s)", tableName, args), []interface{}{}
}
```
insert子句方法传入两个参数：
1. 表名 ➡️ string
2. 插入列名 ➡️ []string

这部分比较简单，只是解析出表名、列名，拼接sql语句进行返回，返回值如下：
```sql
insert into user (name,age)
```

##### delete
```go
// delete子句，input : tableName
func _delete(values ...interface{}) (string, []interface{}) {
	return fmt.Sprintf("delete from %s", values[0]), []interface{}{}
}
```
delete子句只传入表名即可，筛选条件依赖where子句进行注入。

##### value
```go
// 输入values exp : []interface{"bank",25},[]interface{"emma",25}
func _value(values ...interface{}) (string, []interface{}) {
	var sql strings.Builder
	var vars []interface{}
	var sqlArr []string

	sql.WriteString("values ")
	for _, value := range values {
		v := value.([]interface{})
		sqlArr = append(sqlArr, fmt.Sprintf("(%s)", genBindVars(len(v))))
		vars = append(vars, v...)
	}
	sql.WriteString(strings.Join(sqlArr, ","))
	// values (?,?),(?,?)  "bank",25,"emma",25
	return sql.String(), vars
}

// 根据num生成指定数量的?,如 num = 3 ,output = ?,?,?
func genBindVars(num int) string {
	var vars []string
	for i := 0; i < num; i++ {
		vars = append(vars, "?")
	}
	return strings.Join(vars, ", ")
}
```
value子句方法输入多个参数，每个参数都是一个[]interface{}，其流程是将values的每个元素即每个[]interface{}进行处理，根据[]interface{}的长度输出含有指定个数`?`的`(?,...)`，同时将每一个元素添加到待返回的参数列表中。

```sql
values (?,?),(?,?)
"bank",25,"emma",25
```

##### where
```go
// where条件子句，input : name = ? , "bank"...
func _where(values ...interface{}) (string, []interface{}) {
	// where name = ? , "bank"
	desc := values[0]
	args := values[1:]

	return fmt.Sprintf("where %s", desc), args
}
```
where子句方法传入多个参数：
1. where条件 ➡️ string
2. 筛选值 ➡️ []interface{}

逻辑比较简单，只是提取出where条件，并将后面的筛选值聚合成[]interface{}，直接返回，如：
```sql
input : 
where name = ?,age = ?;"bank";25
output : 
where name = ?,age = ?
"bank",25
```

##### order
```go
func _order(values ...interface{}) (string, []interface{}) {
	orderFiled := values[0]
	return fmt.Sprintf("order by %s", orderFiled), []interface{}{}
}
```
order子句方法传入一个参数：
1. 排序字段

拼接sql语句直接返回。

##### limit
```go
func _limit(values ...interface{}) (string, []interface{}) {
	num := values[0]
	return "limit ?", []interface{}{num}
}
```
order子句方法传入一个参数：
1. limit数量

输出如下：
```sql
limit ?
1
```

##### count
```go
// count条件子句，input : tableName
func _count(values ...interface{}) (string, []interface{}) {
	return _select(values[0], []string{"count(*)"})
}
```
count子句方法传入一个参数：
1. 表名 ➡️ string

复用select子句，将`count(*)`作为第二个参数传入。

### log
```go
var (
	errorLog = log.New(os.Stdout, "\033[31m[error]\033[0m ", log.LstdFlags|log.Lshortfile)
	infoLog  = log.New(os.Stdout, "\033[32m[info ]\033[0m ", log.LstdFlags|log.Lshortfile)
	loggers  = []*log.Logger{errorLog, infoLog}
	mu       sync.Mutex
)

var (
	Error  = errorLog.Println
	Errorf = errorLog.Printf
	Info   = infoLog.Println
	Infof  = infoLog.Printf
)

const (
	InfoLevel = iota
	ErrorLevel
	Disable
)

func SetLevel(level int) {
	mu.Lock()
	defer mu.Unlock()

	// level越低，log信息越丰富
	for _, logger := range loggers {
		logger.SetOutput(os.Stdout)
	}

	if ErrorLevel < level {
		// 丢弃错误日志
		errorLog.SetOutput(ioutil.Discard)
	}
	if InfoLevel < level {
		// 丢弃普通日志
		infoLog.SetOutput(ioutil.Discard)
	}
}
```
支持按等级输出日志信息，这部分比较简单，不进行赘述。
### session
session模块和clause是两个核心模块，clause负责具体sql子句的生成，session负责与数据库交互，其主要分成以下几个部分：
1. hook：实现回调函数的相关方法；
2. raw：底层sql调用方法；
3. record：记录操作相关方法；
4. table：表操作相关方法；
5. transaction：支持事务的相关方法；

其中`hook`和`transaction`是功能扩展，`raw`、`record`、`table`是基础功能的实现，下面逐个进行讨论。

对于一个session集成了clause、dialect、schema三个模块，同时维护数据库的连接、事务，还有需要执行的sql和对应的变量，因此session的定义如下：
```go
// Session 一次与数据库交互的会话
type Session struct {
	db   *sql.DB
	tx   *sql.Tx
	sql  strings.Builder
	vars []interface{}

	clause      *clause.Clause
	tableSchema *schema.Schema
	dialect     dialect.Dialect
}
```

为了兼容`db`和`tx`，定义如下结构：
```go
// CommonDB 数据库最小功能集合
type CommonDB interface {
	Query(query string, args ...interface{}) (*sql.Rows, error)
	QueryRow(query string, args ...interface{}) *sql.Row
	Exec(query string, args ...interface{}) (sql.Result, error)
}
```
后续可以将db 和 tx 分别赋值给 CommonDB 类型的变量 commonDB，然后使用 commonDB 来执行数据库操作。这样，无论是使用 sql.db 还是 sql.tx，都可以通过 CommonDB 接口来进行统一的操作
#### raw
```go
// NewSession new session
func NewSession(db *sql.DB, dialect dialect.Dialect) *Session {
	return &Session{
		db:      db,
		dialect: dialect,
		clause:  &clause.Clause{},
	}
}

// Clear 重新初始化session
func (s *Session) Clear() {
	s.sql.Reset()
	s.vars = []interface{}{}
}

// GetDB 获取本session连接的数据库
func (s *Session) GetDB() CommonDB {
	if s.tx != nil {
		return s.tx
	}
	return s.db
}

// Raw 添加sql语句和参数
func (s *Session) Raw(sql string, vars ...interface{}) *Session {
	s.sql.WriteString(sql)
	s.sql.WriteString(" ")
	s.vars = append(s.vars, vars...)
	return s
}

// Query 获取符合查询条件的所有记录
func (s *Session) Query() (*sql.Rows, error) {
	defer s.Clear()
	return s.GetDB().Query(s.sql.String(), s.vars...)
}

// Exec 执行session中的sql语句
func (s *Session) Exec() (sql.Result, error) {
	defer s.Clear()
	return s.GetDB().Exec(s.sql.String(), s.vars...)
}

// QueryRow 获取符合查询条件的第一条记录
func (s *Session) QueryRow() *sql.Row {
	defer s.Clear()
	return s.GetDB().QueryRow(s.sql.String(), s.vars...)
}
```
整体的逻辑比较清晰，封装`Exec()`、`Query()`和`QueryRow()`三个原生方法。

#### table
```go
// Model 解析表结构
func (s *Session) Model(model interface{}) *Session {
	if s.tableSchema == nil || reflect.TypeOf(model) != reflect.TypeOf(s.tableSchema.Model) {
		s.tableSchema = schema.Parse(model, s.dialect)
	}

	return s
}

// GetRefTable 获取当前session关联表结构
func (s *Session) GetRefTable() *schema.Schema {
	return s.tableSchema
}

// CreateTable 创建表
func (s *Session) CreateTable() error {
	tableName := s.GetRefTable().Name
	var columns []string
	for _, field := range s.GetRefTable().Fields {
		columns = append(columns, fmt.Sprintf("%s %s %s", field.Name, field.Type, field.Tag))
	}

	columnsStr := strings.Join(columns, ",")
	sql := fmt.Sprintf("create table %s (%s)", tableName, columnsStr)
	_, err := s.Raw(sql).Exec()
	return err
}

// DropTable 删除表
func (s *Session) DropTable() error {
	tableName := s.GetRefTable().Name
	sql := fmt.Sprintf("drop table if exists %s", tableName)
	_, err := s.Raw(sql).Exec()
	return err
}

// HasTable 判断表是否存在
func (s *Session) HasTable() bool {
	sql, vars := s.dialect.TableExist(s.GetRefTable().Name)
	row := s.Raw(sql, vars...).QueryRow()
	var resName string
	_ = row.Scan(&resName)
	return resName == s.GetRefTable().Name
}
```
对于表操作部分，封装了如下方法：
1. Model：通过struct解析表结构；
2. GetRefTable：获取session关联的表结构；
3. CreateTable：创建表；
4. DropTable：删除表；
5. HasTable：判断表是否存在；

除`Model`方法外逻辑比较简单，都是简单的sql执行，`Model`方法使用了<strong>懒加载</strong>，当`session`中的表结构是空或发生改变时再进行更改。

#### record
这部分的逻辑比较复杂，下面来逐个方法进行讨论。

##### insert
```go
// Insert 插入记录，exp: &User{"bank",25}
func (s *Session) Insert(values ...interface{}) (int64, error) {
	// insert into user (f1,f2) values ("bank",25),("emma",25)
	var recordValues []interface{}
	for _, value := range values {
		// 这里先调用model进行表schema解析
		table := s.Model(value).GetRefTable()
		s.CallMethod(BeforeInsert, value)
		recordValue := table.RecordValues(value)
		recordValues = append(recordValues, recordValue)
		// 添加insert语句
		s.clause.Set(clause.INSERT, table.Name, table.FieldNames)
	}

	s.clause.Set(clause.VALUE, recordValues...)
	sql, vars := s.clause.Build(clause.INSERT, clause.VALUE)
	res, err := s.Raw(sql, vars...).Exec()
	if err != nil {
		return 0, err
	}
	s.CallMethod(AfterInsert, nil)
	return res.RowsAffected()
}
```
insert方法支持传入多个结构体来在表中插入记录，遍历入参，逐个进行处理：
1. 首先将struct解析成表结构；
2. 接着将struct的字段按序打平；
3. 然后将打平后的字段追加到参数集合，并将表名和字段名添加insert语句到clause；
4. 将字段值结合value添加到clause；
5. 按序构建sql语句和参数列表；
6. 执行sql语句；（注意这里参数列表需要以可变参数的形式传入）

##### update
```go
// Update 更改记录，支持输入 : 1."age",26; 2. map[string]interface{}{"age":26};
func (s *Session) Update(values ...interface{}) (int64, error) {
	// update user set col1 = val1,col2 = val2,... where [condition]
	valuesTable, ok := values[0].(map[string]interface{})
	if !ok {
		valuesTable = make(map[string]interface{})
		for i := 0; i < len(values); i += 2 {
			valuesTable[values[i].(string)] = values[i+1]
		}
	}

	s.CallMethod(BeforeUpdate, nil)
	s.clause.Set(clause.UPDATE, s.GetRefTable().Name, valuesTable)
	sql, args := s.clause.Build(clause.UPDATE, clause.WHERE)
	res, err := s.Raw(sql, args...).Exec()
	if err != nil {
		return 0, err
	}
	s.CallMethod(AfterUpdate, nil)
	return res.RowsAffected()
}
```
update方法支持两种输入：
1. 数组形式："age",26
2. map形式：map[string]interface{}{"age":26}

这里核心就是将两种入参统一成map形式，传入clause，再构建sql语句与参数列表，后续步骤与insert一致；

##### delete
```go
// Delete 删除指定记录
func (s *Session) Delete() (int64, error) {
	// delete from user where [condition]
	s.CallMethod(BeforeDelete, nil)
	s.clause.Set(clause.DELETE, s.tableSchema.Name)
	sql, vars := s.clause.Build(clause.DELETE, clause.WHERE)
	res, err := s.Raw(sql, vars...).Exec()
	if err != nil {
		return 0, err
	}
	s.CallMethod(AfterDelete, nil)
	return res.RowsAffected()
}
```
delete方法逻辑简单，将表名传入clause的delete方法即可，构建sql语句时加入where设定的条件。

##### find
```go
// Find 查找匹配的记录，并写入value，value需传入指针
func (s *Session) Find(value interface{}) error {
	s.CallMethod(BeforeQuery, nil)
	// select * from user
	valueSlice := reflect.Indirect(reflect.ValueOf(value))
	// 第一次Elem()调用，获取slice元素类型
	elementType := valueSlice.Type().Elem()
	// 第二次Elem()调用，获取新创建的slice元素实例
	table := s.Model(reflect.New(elementType).Elem().Interface()).GetRefTable()

	s.clause.Set(clause.SELECT, table.Name, table.FieldNames)
	sql, vars := s.clause.Build(clause.SELECT, clause.WHERE, clause.ORDER, clause.LIMIT)
	rows, err := s.Raw(sql, vars...).Query()
	if err != nil {
		return err
	}

	for rows.Next() {
		// 获取创建的slice的每个元素类型
		dest := reflect.New(elementType).Elem()
		var values []interface{}
		for _, name := range s.GetRefTable().FieldNames {
			// 收集dest中每个字段的地址，填充到values中
			values = append(values, dest.FieldByName(name).Addr().Interface())
		}

		// 将rows中的值写入values，即dest的每个字段的地址
		if err := rows.Scan(values...); err != nil {
			return err
		}

		s.CallMethod(AfterQuery, dest.Addr().Interface())
		valueSlice.Set(reflect.Append(valueSlice, dest))
	}

	return rows.Close()
}
```
1. 获取 value 的反射值，并通过 Elem() 方法获取切片元素的类型。
2. 使用切片元素的类型创建一个新的实例，并通过 Model() 方法获取与该实例关联的表信息。
3. 使用表信息设置查询的 SELECT 子句，构建 SQL 语句和参数。
4. 使用 Raw() 方法执行查询，并获取结果集。
5. 遍历结果集的每一行：
   - 创建一个新的目标对象 dest，其类型与切片元素的类型相同。
   - 为每个字段收集目标对象 dest 中字段的地址，并将其添加到 values 切片中。
   - 使用 Scan() 方法将结果集中的值填充到 values 中的地址中，即将值写入目标对象 dest 的字段。
   - 在查询之后，调用 AfterQuery 方法，并将目标对象 dest 的地址作为参数。
   - 将目标对象 dest 添加到切片 valueSlice 中。

##### where
```go
// Where 条件语句，支持链式调用，desc : name = ?,args : "bank"
func (s *Session) Where(desc string, args ...interface{}) *Session {
	var params []interface{}
	// 将desc和args数组打平，统一成数组传入set
	s.clause.Set(clause.WHERE, append(append(params, desc), args...)...)
	return s
}
```
支持链式调用，底层直接调用set方法即可；
这里需要注意由于底层的`_where`方法的入参是`name = ? and age = ? , "bank" , 25`类型，即打平的数组形式，因此在构造入参时需要使用的`s.clause.Set(clause.WHERE, append(append(params, desc), args...)...)`形式，否则传入的`args`不符合预期，会成为一个数组。
##### limit
```go
// Limit Limit子句，支持链式调用
func (s *Session) Limit(num int) *Session {
	s.clause.Set(clause.LIMIT, num)
	return s
}
```
支持链式调用，底层直接调用set方法即可；
##### order
```go
// Order Order子句，支持链式调用
func (s *Session) Order(field string) *Session {
	s.clause.Set(clause.ORDER, field)
	return s
}
```
支持链式调用，底层直接调用set方法即可；
##### first
```go
// First 获取符合条件的第一条记录
func (s *Session) First(value interface{}) error {
	dest := reflect.Indirect(reflect.ValueOf(value))
	destSlice := reflect.New(reflect.SliceOf(dest.Type())).Elem()
	if err := s.Limit(1).Find(destSlice.Addr().Interface()); err != nil {
		return err
	}
	if destSlice.Len() == 0 {
		return errors.New("NOT FOUND")
	}
	dest.Set(destSlice.Index(0))
	return nil
}
```
复用`Find`方法，只是添加`limit`调用，同时读取结果时只读取首个元素即可。

##### count
```go
// Count 获取符合条件的记录数量
func (s *Session) Count() (int64, error) {
	s.clause.Set(clause.COUNT, s.GetRefTable().Name)
	sql, vars := s.clause.Build(clause.COUNT, clause.WHERE)
	res, err := s.Raw(sql, vars...).Exec()
	if err != nil {
		return 0, err
	}

	return res.RowsAffected()
}
```

#### hook
```go
const (
	BeforeQuery  = "BeforeQuery"
	AfterQuery   = "AfterQuery"
	BeforeUpdate = "BeforeUpdate"
	AfterUpdate  = "AfterUpdate"
	BeforeDelete = "BeforeDelete"
	AfterDelete  = "AfterDelete"
	BeforeInsert = "BeforeInsert"
	AfterInsert  = "AfterInsert"
)

// CallMethod 根据method调用session的tableSchema实现的指定的方法，value可以传入实现了method方法的struct，优先使用value结构体实现的方法
func (s *Session) CallMethod(method string, value interface{}) {
	fm := reflect.ValueOf(s.GetRefTable().Model).MethodByName(method)
	if value != nil {
		fm = reflect.ValueOf(value).MethodByName(method)
	}

	if fm.IsValid() {
		params := []reflect.Value{reflect.ValueOf(s)}
		if res := fm.Call(params); len(res) > 0 {
			if err, ok := res[0].Interface().(error); ok {
				log.Error(err)
			}
		}
	}
}
```
hook机制同样是通过反射来实现的，s.RefTable().Model 或 value（即当前会话正在操作的对象），使用 MethodByName 方法反射得到该对象的方法。
将 s *Session 作为入参调用。每一个钩子的入参类型均是 *Session

`callmethod`默认调用使用session中表结构schema对应的struct实现的相关方法，若传入的value不为空，则调用本session正在操作对象的指定方法。

#### transaction
sql中的原生事务如下：
```sql
BEGIN;
DELETE FROM User WHERE Age > 25;
INSERT INTO User VALUES ("Tom", 25), ("Jack", 18);
COMMIT;
```
在 Session 结构体中当 tx 不为空时，则使用 tx 执行 SQL 语句，否则使用 db 执行 SQL 语句。这样既兼容了普通的执行方式，又提供了对事务的支持。
具体实现参考：[stackoverflow](https://stackoverflow.com/questions/16184238/database-sql-tx-detecting-commit-or-rollback)
**engine:**
```go
type TxFunc func(*session.Session) (interface{}, error)

func (e *Engine) Transaction(f TxFunc) (res interface{}, err error) {
	s := e.NewSession()
	if err := s.Begin(); err != nil {
		return nil, err
	}
	defer func() {
		if p := recover(); p != nil {
			_ = s.RollBack()
		} else if err != nil {
			log.Info("come in err rollback")
			_ = s.RollBack()
		} else {
			err = s.Commit()
		}
	}()
	return f(s)
}
```
**session:**
```go
// Begin 开启事务
func (s *Session) Begin() error {
	log.Info("transaction begin")
	var err error
	s.tx, err = s.db.Begin()
	if err != nil {
		log.Error(err)
	}
	return err
}

// Commit 提交事务
func (s *Session) Commit() error {
	log.Info("transaction commit")
	if err := s.tx.Commit(); err != nil {
		log.Error(err)
		return err
	}
	return nil
}

// RollBack 回滚事务
func (s *Session) RollBack() error {
	log.Info("transaction rollback")
	if err := s.tx.Rollback(); err != nil {
		log.Error(err)
		return err
	}
	return nil
}
```
只需要将所有的操作放到一个回调函数`TxFunc`中，作为入参传递给engine.Transaction()，发生任何错误，自动回滚，如果没有错误发生，则提交。

### engine
```go
type Engine struct {
	db      *sql.DB
	dialect dialect.Dialect
}

// NewEngine input : sqlite3,bank.db
func NewEngine(driver, source string) (*Engine, error) {
	db, err := sql.Open(driver, source)
	if err != nil {
		return nil, err
	}

	if err := db.Ping(); err != nil {
		return nil, err
	}

	dial, ok := dialect.GetDialect(driver)
	if !ok {
		return nil, errors.New(fmt.Sprintf("dialect %s not found", driver))
	}
	return &Engine{db: db, dialect: dial}, nil
}

// NewSession 新建session
func (e *Engine) NewSession() *session.Session {
	return session.NewSession(e.db, e.dialect)
}

// Close 关闭数据库连接
func (e *Engine) Close() {
	e.db.Close()
}

type TxFunc func(*session.Session) (interface{}, error)

func (e *Engine) Transaction(f TxFunc) (res interface{}, err error) {
	s := e.NewSession()
	if err := s.Begin(); err != nil {
		return nil, err
	}
	defer func() {
		if p := recover(); p != nil {
			log.Info("come in recover rollback")
			log.Info(p)
			_ = s.RollBack()
		} else if err != nil {
			log.Info("come in err rollback")
			_ = s.RollBack()
		} else {
			err = s.Commit()
		}
	}()
	return f(s)
}
```
Engine 的逻辑非常简单，最重要的方法是`NewEngine`，主要做了两件事：
1. 连接数据库，返回 *sql.DB。
2. 调用 db.Ping()，检查数据库是否能够正常连接。

此外，提供了`Engine`提供了`NewSession()`方法，这样可以通过`Engine`实例创建会话，进而与数据库进行交互了。
对于`Transaction`方法已在上一节中介绍过了。

## 总结
通过这个小型项目的学习总结，学习到了一个orm的构建流程，过程中学习到：
1. golang中reflect的实践练习；
2. orm的底层原理；
3. 日志的等级控制；
4. tag的使用；

目前实现的功能比较简单，后续可以继续进行研究，扩展功能，如：
1. join、group，having等语句的支持；
2. 多条where的链式调用，目前只支持单个where的调用，若有多个条件需要按照`name = ? and age = ?`的形式写入where，后续可以参考`gorm`的实现丰富and、or逻辑的链式调用；
3. 增加mysql连接池的实现；
4. ...

本文的整体结构如下：
![GemmaORM_struct](./fig-02.webp)


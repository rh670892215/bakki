---
title: "重构-改善既有代码的设计"
date: 2023-05-25
summary: "《重构：改善既有代码的设计》读书笔记：何时重构，以及需要重构的 23 种代码坏味道。"
tags: ["工程实践", "读书笔记"]
draft: false
---

重构：使用一系列重构手法，在不改变可观察行为的前提下，调整其结构。

何时重构：事不过三，三则重构；

## **需要重构的场景：（23种坏味道）**
1. 神秘命名；
1. 重复代码；
1. 过长函数；（当感觉要写注释时来说明什么的时候，就可以把需要说明的东西写进一个函数，并以其用途命名）
1. 过长参数列表；
1. 全局变量；（随处可修改，及其不可控，应将其封装，并限制作用域）；
1. 可变数据；（封装数据）
1. 发散式变化：（某个模块经常因为不同的原因在不同的方向上发生变化）应该要高内聚，低耦合；
1. 霰弹式修改：每遇到某种变化时，都必须在许多不同的类中作出许多小修改，应使用搬移函数和搬移字段把所有需要修改的代码放进同一个模块里；
1. 依恋情结：一个函数跟另一个模块中的函数或者数据交流格外频繁，远胜于在自己所处模块内部的交流，应使用搬移函数将函数和数据放在一起；
1. 数据泥团：在多个地方出现相同的三四项数据，应考虑将者三四项数据封装成类；
1. 基本类型偏执；
1. 重复的switch；
1. 循环语句：使用管道操作替代（如filter和map）；
1. 冗余的元素：某些函数或类只是简简单单的包装了一层，名称和实现看起来一模一样，并只使用了一次，这时可以删除；
1. 夸夸其谈通用性；
1. 临时字段：类内部的某个字段仅为特定情况而设；
1. 过长的消息链；
1. 中间人：某个类的接口有一半的函数都委托给其他类，应移除中间人；
1. 内幕交易：两个模块间频繁交换数据，应将公共子类提取出来；
1. 过大的类；
1. 异曲同工的类；
1. 纯数据类：应把处理数据的行为从客户端移到纯数据类中；
1. 被拒绝的馈赠；

## **重构的方法：**
- 提炼函数：若需要花时间浏览一段代码才能弄清它到底在干什么，那么就应该将其提炼到一个函数中；
- 内联函数：某些函数的内部代码和函数名称同样清晰易懂可以进行内联，或者有一群组织不合理的函数，可以将它们内联到一个大型函数中，在重新提炼小函数；做法如下：
  - 检查函数，确定它不具有多态性；
  - 找出这个函数的所有调用点；
  - 将这个函数的所有调用点都替换成函数本体；
  - 每次替换之后，执行测试；
  - 删除该函数的定义；
- 提炼变量：表达式有可能非常复杂而难以阅读，局部变量可以帮助我们将表达式分解成比较容易管理的形式；
- 内联变量：有时变量名字不比表达式本身更具表现力；
- 改变函数声明：函数命名、参数列表
- 封装变量：对于所有可变数据，只要它的作用域超出单个函数，就可以将其封装起来，只允许通过函数访问；
- 变量改名：
- 引入参数对象：使用数据结构代替数据泥团，提炼数据结构之后可以将函数封装成类中的方法；
- 函数组合成类：当一组函数形影不离的操作同一块数据（通常是将这块数据作为参数传递给函数），此时可以组建一个类；
- 函数组合成变换：有时需要把数据“喂”给一个程序，让他计算出各种派生信息，这些派生信息可能会在几个不同的地方用到，因此这些计算逻辑也常会在用到派生数据的地方重复；

重构方法如下：

1. 采用数据变换函数：输入是源数据，计算出所有派生数据，将派生数据以字段的形式填入输出数据；
2. 将函数组合成类：先用源数据创建一个类，再把相关的计算逻辑搬移到类中；（若需要对源数据进行更新，使用这种方法较好）
- 拆分阶段：当一段代码在处理两件不同的事，可以把它拆分成独立的模块；
  - 将两个阶段的代码提炼成更独立的函数->引入中转数据结构，将其作为参数添加到提炼出的新函数的参数列表->测试

## **封装：**
### **封装记录：**
使用类代替记录型结构（如map），不必把所有大型的数据结构都封装成类（每个字段对应一条属性），合理混用取值函数和对象更明智；
```javaScript
organization = {name: "Acme Gooseberries", country: "GB"};
⬇️
class Organization {
　constructor(data) {
　　this._name = data.name; 
　　this._country = data.country;
　}
　get name()    {return this._name;} 
　set name(arg) {this._name = arg;}
　get country()    {return this._country;} 
　set country(arg) {this._country = arg;}
}
```
### **封装集合：**
封装集合时若只对集合变量进行了封装，依然让取值函数返回集合本身，使得集合的成员可以直接被修改；

做法：

1. 若集合的引用尚未封装，先用封装变量封装他；
2. 在类上添加用于“添加集合元素”和“移除集合元素”的函数；
3. 修改集合的取值函数，使其返回一份只读的数据，可以使用只读代理或数据副本；

```javaScript
class Person {
  get courses() {return this._courses;}
  set courses(aList) {this._courses = aList;}
⬇️
class Person {
  get courses() {return this._courses.slice();}
  addCourse(aCourse) { ... }
  removeCourse(aCourse) { ... }
```
### **以对象取代基本类型：**
当某个数据不仅仅局限于打印时，可以为其创建一个新类，后续添加的业务逻辑就可以直接添加到类里面去了；
```javaScript
orders.filter(o => "high" === o.priority
               || "rush" === o.priority);

⬇️

orders.filter(o => o.priority.higherThan(new Priority("normal")))
```
### **以查询取代临时变量：**
对于只被计算一次且不再修改的变量适用，对于做快照用途的临时变量该方法不适用；
```javaScript
const basePrice = this._quantity * this._itemPrice; 
if (basePrice > 1000)
  return basePrice * 0.95; 
else
  return basePrice * 0.98;

⬇️

get basePrice() {this._quantity * this._itemPrice;}
...
if (this.basePrice > 1000)
  return this.basePrice * 0.95;
else
  return this.basePrice * 0.98;
```

### **提炼类：**
即分解类，当发现子类化只影响类的部分特性，或者某些特性需要以一种方式来子类化，某些特性则需要以另一种方式子类化，这是就需要分解原来的类了；
```javaScript
class Person {
　get officeAreaCode() {return this._officeAreaCode;} 
　get officeNumber()   {return this._officeNumber;}

⬇️

class Person {
　get officeAreaCode() {return this._telephoneNumber.areaCode;} 
　get officeNumber()   {return this._telephoneNumber.number;}
}
class TelephoneNumber {
　get areaCode() {return this._areaCode;} 
　get number()   {return this._number;}
}
```
### **内联类：**
若一个类不再承担足够的责任，不再有单独存在的理由，就需要将其“萎缩”进其他的类中；
```javaScript
class Person {
　get officeAreaCode() {return this._telephoneNumber.areaCode;} 
　get officeNumber() 　{return this._telephoneNumber.number;}
}
class TelephoneNumber {
　get areaCode() {return this._areaCode;} 
　get number() {return this._number;}
}

⬇️

class Person {
　get officeAreaCode() {return this._officeAreaCode;} 
　get officeNumber()　 {return this._officeNumber;}
```
### **隐藏委托关系：**
“如果某些客户端先通过服务对象的字段得到另一个对象（受托类），然后调用后者的函数，那么客户就必须知晓这一层委托关系。万一受托类修改了接口，变化会波及通过服务对象使用它的所有客户端。我可以在服务对象上放置一个简单的委托函数，将委托关系隐藏起来，从而去除这种依赖。这么一来，即使将来委托关系发生变化，变化也只会影响服务对象，而不会直接波及所有客户端。
```javaScript
manager = aPerson.department.manager;

⬇️

manager = aPerson.manager; 

class Person {
  get manager() {return this.department.manager;}//防止客户端知道department的工作原理（department负责追踪“经理”这条信息），建立一个简单的委托函数

```
### **移除中间人：**
为了隐藏委托关系的封装是有代价的，每当客户端要使用受托类的新特性的时候，就必须在服务端添加一个简单的委托函数，随着功能的增多，越来越多的转发函数会很复杂，此时需要移除中间人；

```javaScript
manager = aPerson.manager;

class Person {
  get manager() {return this.department.manager;}//防止客户端知道department的工作原理（department负责追踪“经理”这条信息），建立一个简单的委托函数

⬇️

manager = aPerson.department.manager;
```
### **替换算法：**
有时会发现，与原先的做法相比，有更简单的解决方案，此时需要替换原先的算法；
```javaScript
function foundPerson(people) {
　for(let i = 0; i < people.length; i++) { 
　　if (people[i] === "Don") {
　　　return "Don";
　　}
　　if (people[i] === "John") { 
　　　return "John";
　　}
　　if (people[i] === "Kent") { 
　　　return "Kent";
　　}
　}
　return "";
}

⬇️

function foundPerson(people) {
　const candidates = ["Don", "John", "Kent"];
　return people.find(p => candidates.includes(p)) || '';
}
```
## **搬移特性：**
### **搬移函数：**
函数频繁使用其他上下文的元素，而对自身上下文中的元素却关心甚少；
```javaScript
class Account {
　get overdraftCharge() {…}

⬇️

class AccountType {
    get overdraftCharge() {...}
```
### **搬移字段：**
若源字段得到了良好的封装，改造起来会比较容易；
```javaScript
class Customer {
  get plan() {return this._plan;}
  get discountRate() {return this._discountRate;}

⬇️

class Customer {
  get plan() {return this._plan;}
  get discountRate() {return this.plan.discountRate;}
```
### **搬移语句到函数：**
当调用某个函数时，总有一些相同的代码也需要每次执行，那么可以考虑将此段代码合并到函数里；

```javaScript
result.push(`<p>title: ${person.photo.title}</p>`); 
result.concat(photoData(person.photo));


function photoData(aPhoto) { 
　return [
　　`<p>location: ${aPhoto.location}</p>`,
　　`<p>date: ${aPhoto.date.toDateString()}</p>`,
 ];
}

⬇️

result.concat(photoData(person.photo));


function photoData(aPhoto) { 
　return [
　　`<p>title: ${aPhoto.title}</p>`,
　　`<p>location: ${aPhoto.location}</p>`,
　　`<p>date: ${aPhoto.date.toDateString()}</p>`,
　];
}
```
### **搬移语句到调用者：**
以往在多个地方共用的行为，现在需要在某些调用点面前表现出不同的行为，此时需要将表现不同的行为从函数里搬移到其调用处；
```javaScript
emitPhotoData(outStream, person.photo); 

function  emitPhotoData(outStream, photo) {
　outStream.write(`<p>title: ${photo.title}</p>\n`); 
　outStream.write(`<p>location: ${photo.location}</p>\n`);
}

⬇️

emitPhotoData(outStream, person.photo); 
outStream.write(`<p>location: ${person.photo.location}</p>\n`);

function emitPhotoData(outStream, photo) {
　outStream.write(`<p>title: ${photo.title}</p>\n`);
}
```
### **以函数调用取代内联代码：**
善用函数可以将相关的行为打包起来，可以减少重复代码，提高代码表达力；
```javaScript
let appliesToMass = false; 
for(const s of states) {
  if (s === "MA") appliesToMass = true;
}

⬇️

appliesToMass = states.includes("MA");
```
### **移动语句：**
尽量让相关联的代码一起出现；移动代码时，若待移动代码片段中引用的变量在另一个代码片段中被修改了，那就不能将前者安全的移动到后者之后；
### **拆分循环：**
若一个循环一次做了多件事，可以将其拆分成多次循环，每次循环负责一件事（大多数情况下，多次循环不会成为性能的瓶颈）
### **以管道取代循环：**
（目前了解go语言没有书中所说形式的管道，暂未阅读）
### **移除死代码：**
删除掉不使用的代码，可以在删除的位置添加注释，提一下这段代码的存在，以及他被移除的那个提交的版本号；

## **重新组织数据：**
### **拆分变量：**
若变量承担多个责任，那他就应该被替换成多个变量，每个变量只承担一个责任；
```javaScript
let temp = 2 * (height + width); 
console.log(temp);
temp = height * width; 
console.log(temp);

⬇️

const perimeter = 2 * (height + width); 
console.log(perimeter);
const area = height * width; 
console.log(area);
```
### **字段改名：**
### **以查询取代派生变量：**
若计算使用的源数据会被修改，则对象风格（把一系列计算得出的属性包装在数据结构中）更好，若源数据不可变，或派生数据用过即弃，则对象风格和函数风格（将一个数据结构变换成另一个数据结构）都可以；
```javaScript
get discountedTotal() {return this._discountedTotal;} 
set discount(aNumber) {
　const old = this._discount; 
　this._discount = aNumber; 
　this._discountedTotal += old - aNumber;
}

⬇️

get discountedTotal() {return this._baseTotal - this._discount;} 
set discount(aNumber) {this._discount = aNumber;}
```
### **将引用对象改为值对象：**
引用对象，在更新其属性时，会保留原对象不动，更新内部对象的属性；值对象，会替换整个内部对象，新对象有我们想要的属性值；

做法：

1. 检查重构目标是否是不可变对象，或者是否可以修改成不可变对象；
2. 用移除设值函数注意去点所有设值函数；
3. 提供一个基于值的相等性判断函数，在其中使用值函数；（使用值判断相等性）

```javaScript
class Product {
  applyDiscount(arg) {this._price.amount -= arg;}

⬇️

class Product { 
  applyDiscount(arg) {
    this._price = new Money(this._price.amount - arg, this._price.currency);
  }
```
### **将值对象改为引用对象：**
多个数据结构共享相同的数据，此时每个数据结构都维护一份数据不合理，可以使用引用对象；

做法：

1. 为相关对象创建一个仓库；
2. 确保构造函数有办法找到关联对象的正确实例；
3. 修改宿主对象的构造函数，令其从仓库中获取关联对象；

```javaScript
let customer = new Customer(customerData);


⬇️

let customer = customerRepository.get(customerData.id);
```
## **简化条件逻辑：**
### **分解条件表达式：**
和提炼函数一个应用场景；

```javaScript
if (!aDate.isBefore(plan.summerStart) && !aDate.isAfter(plan.summerEnd)) 
　charge = quantity * plan.summerRate;
else
　charge = quantity * plan.regularRate + plan.regularServiceCharge;

⬇️

if (summer())
　charge = summerCharge(); 
else
　charge = regularCharge();
```
### **合并条件表达式：**
使用“逻辑与”和“逻辑或”将一连串的条件检查合并成一个条件表达式；
### **以卫语句取代嵌套条件表达式：**
```javaScript
function getPayAmount() { 
　let result;
　if (isDead)
　　result = deadAmount(); 
　else {
　　if (isSeparated)
　　　result = separatedAmount(); 
　　else {
　　　if (isRetired)
　　　　result = retiredAmount(); 
　　　else
　　　　result = normalPayAmount();
　　}
　}
　return result;
}

⬇️

function getPayAmount() {
　if (isDead) return deadAmount();
　if (isSeparated) return separatedAmount(); 
　if (isRetired) return retiredAmount(); 
　return normalPayAmount();
}
```
### **以多态取代条件表达式：**
做法：

1. 若现有的类不具备多态行为。将用工厂函数创建，令工厂函数返回恰当的对象实例；
2. 在调用方代码中使用工厂函数获得对象实例；
3. 将有条件逻辑的函数移到超类中；
4. 任选一个子类，在其中建立一个函数，使之覆写超类中容纳条件表达式的那个函数。将与该子类相关表达式分支复制到新函数中，并对他进行适当调整；

```javaScript
switch (bird.type) {
　case 'EuropeanSwallow': 
　　return "average";
　case 'AfricanSwallow':
　　return (bird.numberOfCoconuts > 2) ? "tired" : "average"; 
　case 'NorwegianBlueParrot':
　　return (bird.voltage > 100) ? "scorched" : "beautiful"; 
　default:
　　return "unknown";

⬇️

class EuropeanSwallow { 
　get plumage() {
　　return "average";
　}
class AfricanSwallow { 
　get plumage() {
　　 return (this.numberOfCoconuts > 2) ? "tired" : "average";
　}
class NorwegianBlueParrot { 
　get plumage() {
　　 return (this.voltage > 100) ? "scorched" : "beautiful";
 }

```
### **引入特例：**
一个数据结构的使用者都在检查某个特殊的值，并且当这个特殊值出现时所做的处理也都相同，此时可以把这个处理逻辑收拢到一处；

```javaScript
Class Site{
    get customer() {return this._customer;}
}

if (aCustomer === "unknown") customerName = "occupant";

⬇️

Class Site{
    return (this._customer === "unknown") ? new UnknownCustomer() : this._customer;
}

class UnknownCustomer {
    get name() {return "occupant";}
```
### **引入断言：**
当发现代码某个假设条件始终是真，可以加入一个断言明确说明这种情况，可以预防错误；

## **重构API：**
### **将查询函数和修改函数分离：**
若遇到一个“既有返回值又有副作用”的函数，应该试着将查询动作从修改动作中分离出来；

```javaScript
function getTotalOutstandingAndSendBill() {
  const result = customer.invoices.reduce((total, each) => each.amount + total, 0);
  sendBill();
  return result;
}

⬇️

function totalOutstanding() {
  return customer.invoices.reduce((total, each) => each.amount + total, 0);
}
function sendBill() { 
  emailGateway.send(formatBill(customer));
}
```
### **函数参数化：**
若两个函数逻辑相似，只有一些字面量不同，可以将其合并成一个函数，以参数的形式传入不同的值；
```javaScript
function tenPercentRaise(aPerson) { 
  aPerson.salary = aPerson.salary.multiply(1.1);
}
function fivePercentRaise(aPerson) { 
  aPerson.salary = aPerson.salary.multiply(1.05);
}

⬇️

function raise(aPerson, factor) {
  aPerson.salary = aPerson.salary.multiply(1 + factor);
}
```
### **移除标记参数：**
若调用者传入的是程序中的流动数据，这样的参数不算是标记参数；只有调用者直接传入字面量值，这才是标记参数。在函数实现内部，若参数值只是作为数据传给其他参数，这就不是标记参数；只有当参数值影响了函数内部的控制流，这才是标记参数；
### **保持对象完整：**
若代码从一个记录结构中导出几个值，然后又把这几个值一起传递给一个函数，应该把整个记录传给这个函数，在函数体内部导出所需的值；

```javaScript
const low = aRoom.daysTempRange.low; 
const high = aRoom.daysTempRange.high; 
if (aPlan.withinRange(low, high))

⬇️

if (aPlan.withinRange(aRoom.daysTempRange))


```
### **以查询取代参数：**
函数的参数列表应总结函数的可变性，标示出函数可能体现出行为差异的主要方式，参数列表应该尽量避免重复，若调用函数时传入一个值，这个值由函数自己获得也是同样容易，这就是重复；（获得正确的参数值的责任从调用方转移到函数本身）

```javaScript
availableVacation(anEmployee, anEmployee.grade); 

function availableVacation(anEmployee, grade) {
  // calculate vacation...

⬇️

availableVacation(anEmployee)

function availableVacation(anEmployee) { 
  const grade = anEmployee.grade;
  // calculate vacation...
```
### **以参数取代查询：**
使目标函数不再依赖某个元素，可以把这个元素的值以参数的形式传递给该函数；
### **移除设值函数：**
若不希望对象的某个字段在对象在对象创建之后不再改变，应该去掉该字段的设值函数；
### **以工厂函数取代构造函数：**
```javaScript
leadEngineer = new Employee(document.leadEngineer, 'E');

⬇️

leadEngineer = createEngineer(document.leadEngineer);
```
### **以命令取代函数：**
将函数封装成自己的对象，称作“命令对象”；命令对象为处理复杂计算提供了强大的机制，可以轻松的将原本复杂的函数拆解成多个方法，彼此之间通过字段共享状态；（当需要命令对象提供的某种能力而普通的函数无法提供时，才选择这种方式）

```javaScript
function score(candidate, medicalExam, scoringGuide) { 
  let result = 0;
  let healthLevel = 0;
  // long body code
}

⬇️

class Scorer {
  constructor(candidate, medicalExam, scoringGuide) { 
    this._candidate = candidate;
    this._medicalExam = medicalExam; 
    this._scoringGuide = scoringGuide;
  }

  execute() { 
    this._result = 0;
    this._healthLevel = 0;
    // long body code
  }
}
```
### **以函数取代命令：**
大多数时候，只是想调用一个函数，且该函数不复杂，此时就可以考虑将命令对象变回函数；

## **处理继承关系：**
- 函数上移：

若某个函数在各个子类中的函数体都相同，此时可以进行函数上移；

```javaScript
class Employee {...}

class Salesman extends Employee { 
　get name() {...}
}

class Engineer extends Employee { 
　get name() {...}
}

⬇️

class Employee { 
　get name() {...}
}

class Salesman extends Employee {...} 
class Engineer extends Employee {...}
```

- 字段上移：子类字段名字、含义类似，存在重复，应将其提炼到超类中；
- 构造函数本体上移：
- 函数下移：若超类中的某个函数只与一个子类有关，那么最好将其从超类中移动到真正关心它的子类中去；
- 字段下移：若一个字段只被一个子类用到，就将其搬移到需要该字段的子类中去；
- 以子类取代类型码：有时需要表现“相似但又不同的东西”，此时可以引入子类，可以用多态取代条件表达式；

```javaScript
function createEmployee(name, type) { 
  return new Employee(name, type);
}

⬇️

function createEmployee(name, type) { 
  switch (type) {
    case "engineer": return new Engineer(name); 
    case "salesman": return new Salesman(name); 
    case "manager": return new Manager (name);
  }
```

- 移除子类：子类的用处太少时，可以将其移除，新建一个字段来表示不同的子类，新建工厂函数来创建字段值不同的不同对象，来表示不同的子类的含义；
- 提炼超类：若两个类在做相似的事，可以利用继承机制将他们的相似之处提炼到超类（字段上移、函数上移）；
- 折叠继承体系：随着继承体系的演进，有时一个类与超类差别已经不大了，此时需要将超类和子类合并起来；（需要明确删除子类还是超类）
- 以委托取代子类：委托优于继承，继承只能处理一个方向上的变化，同时给类之间引入了非常紧密的关系，而委托时对象之间常规的关系（对于不同变化的原因，可以委托给不同的类），使用委托接口更清晰，耦合更少；

做法：

1. 创建一个空的委托类，这个类的构造函数接受所有子类特有的数据项，并且经常以参数的形式接受一个指回超类的引用；
2. 在超类中添加一个字段，用于安放委托对象；
3. 修改子类的创建逻辑，使其初始化上述委托字段，放入一个委托对象的实例；
4. 选择一个子类中的函数，将其移入委托类；
5. 若被搬移的源函数还在子类之外被调用了，就把留在源类中的委托代码从子类移到超类，并在委托代码前加上卫语句，检查委托对象存在。若子类之外没有其他调用者，就移除死代码；

```javaScript
class Order {
　get daysToShip() {
　　return this._warehouse.daysToShip;
　}
}


class PriorityOrder extends Order { 
　get daysToShip() {
　　return this._priorityPlan.daysToShip;
　}
}

⬇️

class Order {
　get daysToShip() {
　　return (this._priorityDelegate)
　　　? this._priorityDelegate.daysToShip
　　　: this._warehouse.daysToShip;
　}
}


class PriorityOrderDelegate { 
　get daysToShip() {
　　return this._priorityPlan.daysToShip
　}
}
　}
}
```

- 以委托取代超类：子类的所有实例都应该是超类的实例，通过超类的接口来使用子类的实例应该完全不出问题。若超类的一些函数对子类并不适用，就应该将部分职能委托给另一个对象，使用委托表达“这是另一个东西，我只是需要其中携带的一些功能”

做法：

1. 在子类中新建一个字段，使其引用超类的一个对象，并将这个委托引用初始化为超类的新实例；
2. 针对超类的每个函数，在子类中创建一个转发函数，将调用请求转发给委托引用；
3. 当所有超类函数都被转发函数覆写后，就可以去掉继承关系；

```javaScript
class List {...}
class Stack extends List {…}

⬇️

class Stack { 
  constructor() {
    this._storage = new List();
  }
}
class List {...}
```
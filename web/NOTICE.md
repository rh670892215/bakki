# 第三方来源与许可证声明

本站前端的形式与交互借鉴自下面两个开源个人站，并原样使用了一段开源的噪声函数。三者都以 MIT 许可证发布。
借鉴的方式是按它们的版式与交互参数在本站代码里重写，没有引入它们的依赖；其中个别样式数值（如汉堡按钮的过渡时序、按钮的错位阴影）
和着色器里的配色公式与原实现一致，所以在这里保留版权声明。页脚与关于页另有署名链接。

| 来源 | 版权声明 | 本站用到的地方 |
|---|---|---|
| [bchiang7/v4](https://github.com/bchiang7/v4)（v4.brittanychiang.com） | Copyright (c) 2018 Brittany Chiang | 编号导航与滚动收起、两侧竖栏、错落进场、滚动浮现、竖排标签面板、图文交错的精选项目、卡片网格、按钮、头像相框、归档表、手机抽屉菜单（`src/app/globals.css`、`src/components/`） |
| [HamishMW/portfolio](https://github.com/HamishMW/portfolio)（hamishw.com） | Copyright (c) 2020 Hamish Williams | 首屏球体的几何、相机、光照参数与配色公式（`src/features/home/sphere*.ts(x)`），解码文字（`src/components/decoder-text.tsx`），轮换词的色块揭开（`src/features/home/rotating-word.tsx`） |
| [ashima/webgl-noise](https://github.com/ashima/webgl-noise) | Copyright (c) 2011 Stefan Gustavson | 周期性经典柏林噪声 `pnoise` 及其辅助函数，原样使用（`src/features/home/sphere-shaders.ts`） |

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

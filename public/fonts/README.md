# 自托管字体

英文使用 `yuban-sans.woff2`。它由 Mona Sans（`@fontsource-variable/mona-sans` 5.3.1 的 `mona-sans-latin-wdth-normal.woff2`）裁剪而来，只保留字重 400 到 900、字宽 100% 到 125% 和页面用到的拉丁字符。按 SIL OFL 对保留名称的要求，修改后改名为 Yuban Sans，许可证见 `yuban-sans-LICENSE.txt`。

## MiSans

官网只加载本地字形，新增文字缺字时由系统字体补齐。字重 400、650、900 分别使用 MiSans Regular、Semibold、Heavy。声明在 `src/styles/base.css`，首屏预加载见 `index.html`。

更新文案后，可在项目根目录运行下列脚本重新生成字体。先安装 Python 的 fonttools 和 brotli，并将 [MiSans 官方字体](https://hyperos.mi.com/font-download/MiSans.zip) 解压到临时工作目录。通过 `MISANS_TTF` 环境变量指定含有 TrueType 字体的目录。

```python
import os, re, subprocess, tempfile
from pathlib import Path

chars = set(chr(i) for i in range(32, 127))
chars.update('，。、：；！？——…·「」『』（）《》“”‘’—×✓→–')
for path in [Path('index.html'), *Path('src').rglob('*.vue'), *Path('src').rglob('*.ts')]:
    # 注释里的字不会显示，不收进字体
    text = re.sub(r'<style[\s\S]*?</style>|<!--[\s\S]*?-->|/\*[\s\S]*?\*/|(?m:(?<![:"\'])//.*$)', '', path.read_text())
    chars.update(text)

with tempfile.TemporaryDirectory() as work:
    glyphs = Path(work) / 'glyphs.txt'
    glyphs.write_text(''.join(sorted(chars)))
    for name, weight in [('Regular', 400), ('Semibold', 650), ('Heavy', 900)]:
        font = Path(os.environ['MISANS_TTF']) / f'MiSans-{name}.ttf'
        subprocess.run(['pyftsubset', font, f'--text-file={glyphs}', '--flavor=woff2',
                        f'--output-file=public/fonts/sub-{weight}.woff2',
                        '--layout-features=kern,liga,ccmp,locl,mark,mkmk',
                        '--notdef-outline', '--recalc-bounds'], check=True)
```

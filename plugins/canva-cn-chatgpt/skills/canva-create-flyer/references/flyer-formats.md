<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# Flyer formats

**Last verified:** 2026-11-25
**尺寸依据**　以 ISO 216、ANSI 纸张标准和中国版 `resize-design` 的实时定义为准。工具或纸张规范变化时重新核实。

## Choosing a size

| The user says | Use |
|---|---|
| Names a size | That size |
| Nothing, and the region uses ISO paper | A4 portrait |
| Nothing, and the flyer is for the United States or Canada | US Letter portrait |
| "Small flyer", "handout", "leaflet to drop in letterboxes" | A5, or Half Letter in the United States or Canada |
| "Rack card", "DL", "fits in an envelope" | DL |
| Screen only (email, chat, website) | A4 or US Letter portrait, unless they name a pixel size |

## 中国版指定尺寸

生成候选时不能传入精确像素。读取可编辑设计后用 `resize-design` 根据下表新建指定尺寸的副本，复核标题、行动提示和地址有无遮挡。

## Paper sizes

Portrait dimensions; swap width and height for landscape. Pixel values are the physical size at 96 pixels per inch, which is how Canva reports an A4 page, and are for a custom canvas in `resize-design`, which takes width and height in pixels.

| Size | Millimetres | Inches | Pixels (96 per inch) |
|---|---:|---:|---:|
| A4 | 210 × 297 | 8.27 × 11.69 | 794 × 1123 |
| A5 | 148 × 210 | 5.83 × 8.27 | 559 × 794 |
| A6 | 105 × 148 | 4.13 × 5.83 | 397 × 559 |
| DL | 99 × 210 | 3.90 × 8.27 | 374 × 794 |
| US Letter | 216 × 279 | 8.5 × 11 | 816 × 1056 |
| Half Letter | 140 × 216 | 5.5 × 8.5 | 528 × 816 |

## Print hand-off notes

- **Safe margin.** Keep text and logos at least 5 mm (about 0.2 in) inside every edge. Trimming is not exact.
- **Bleed.** A background or photo meant to run to the edge needs to extend past it, typically 3 mm (0.125 in). Bleed and crop marks are set in the Canva editor's download options; list them as a manual step when the user is sending the file to a print shop.
- **File type.** PDF for print. PNG or JPG for screen.
- **Home or office printers** leave a white border on every edge. Tell the user when the design has an edge-to-edge background.
- **Proof.** Recommend one printed copy before a full run, to check type size and colour on paper.

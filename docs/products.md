# Product catalogue

Every product is a real project file opened through the same import path a user's file takes
(`src/data/products.ts`), and each one ships two versions: the coloured piece and the same size
empty. Sizes are **counted** where the reference allowed counting and marked **تقدير** (estimate)
where the piece was only seen worn at an angle.

| المنتج      | النوع    | الغرزة           | المقاس                         | عدد الخرز | الباليت                                 | الحالة |
| ----------- | -------- | ---------------- | ------------------------------ | --------- | --------------------------------------- | ------ |
| سوار بنان   | سوار عُقد | عُقد (نول مغربي)  | ١٧ عرض × ١٤٢ لفّة (٢٠ × ١٧٠ مم) | ٢٬٤١٤     | بيج كريمي ١٬٥٦٠ · سالمون ٥٦٨ · أزرق ٢٨٦ | تقدير  |
| حلق ورقة    | حلق      | غرزة طوب (brick) | ٣ عرض × ٦ لتحت (١٨ × ٣٦ مم)    | ١٦        | كريمي لؤلؤي ١٠ · أخضر مريمي ٦           | معدود  |
| حلق شيفرون  | حلق      | غرزة طوب (brick) | ٧ عرض × ٨ لتحت (١٤ × ١٦ مم)    | ٥٦        | عنابي ٢٤ · ذهبي ٢٠ · كريمي ١٢           | تقدير  |
| إسورة عريضة | إسورة    | peyote           | ١٣ عرض × ٨٥ لفّة (٢٦ × ١٧٠ مم)  | ١٬١٠٥     | عنابي ٦٠٠ · ذهبي ٣٧٠ · كريمي ١٣٥        | تقدير  |
| عقد بمعلّقة  | عقد      | peyote           | ٩ عرض × ٢٦ لتحت (١٨ × ٥٢ مم)   | ١٥٨       | عنابي ٤٤ · ذهبي ٧٤ · كريمي ٤٠           | تقدير  |
| تشوكر عنابي | تشوكر    | peyote           | ١٨٠ لفّة × ٩ لتحت (٣٦٠ × ١٨ مم) | ١٬٦٢٠     | عنابي ٨٤٠ · ذهبي ٥٧٠ · كريمي ٢١٠        | تقدير  |

## مقاسات مبنية على افتراض مكتوب

كل مقاس في الجدول مبني على حجم خرزة واحد، والافتراض مكتوب هنا صريحًا:

- **محيط رسغ ١٧٠ مم** (بالغ). سوار بنان: خيط ١٫٢ مم × ١٤٢ لفّة = ١٧٠٫٤ مم، وعرضه ١٧ × ١٫٢ = ٢٠٫٤ مم.
  إسورة عريضة: خرز ٢ مم × ٨٥ لفّة = ١٧٠ مم، وعرضها ١٣ × ٢ = ٢٦ مم.
- **محيط رقبة ٣٦٠ مم**. تشوكر عنابي: خرز ٢ مم × ١٨٠ لفّة = ٣٦٠ مم، وارتفاعه ٩ صفوف × ٢ مم = ١٨ مم.
- حلق ورقة: خرز ٦ مم (مقروء من الفيديو) → ٣ × ٦ مم = ١٨ مم عرض و٦ × ٦ = ٣٦ مم طول.
- إسورة بشراشيب: الباند ١١ خرزة × ٢ مم = ٢٢ مم، والشراشيب أربع أعمدة (عمودين خرز وعمودين فراغ) = ٨ مم،
  فالعرض الكلي ٣٠ مم، واللفّات ٨٥ × ٢ = ١٧٠ مم. الشراشيب متموّلة في الشبكة كأعمدة زيادة، مش خيوط مرسومة.
- **محيط إصبع ٥٨ مم** (مقاس ٩ تقريبًا). خاتم عنابي: خرز ٢ مم × ٢٩ لفّة = ٥٨ مم، وعرضه ٥ × ٢ = ١٠ مم.
- حلق شيفرون: ٢ مم (تقدير) → ١٤ × ١٦ مم. عقد بمعلّقة: ٢ مم (تقدير) → المعلّقة ١٨ × ٥٢ مم، والسلسلة خيط مش خرز.

`tests/unit/products.test.ts` بيفشّل البناء لو أي إسورة أو تشوكر ما قفلتش على المحيط ده (١٥٠–٢٠٠ مم للرسغ، ٣٠٠–٤٠٠ مم للرقبة، ٤٥–٦٥ مم للإصبع).

## حلق ورقة — how the numbers were reached

Counted on the working diagram in `video-b7a9e3d9`: five rows of two cream beads (10) alternating
with six single green beads (6) — 16 large beads. The green column is offset by half a bead against
the cream pairs, which is what makes it brick stitch and not peyote. The diagram labels its spacer
beads «1.5mm silver seed beads»; they sit between the large beads and are structure, not pattern
colour, so they are not in the palette.

The model is 3 across × 6 down — the piece's own shape, as Ahmed asked: the widest row has three
beads and the piece is six rows deep. The first row holds the single green bead that the hanger
passes through; rows two to six hold cream–green–cream. The brick offset is drawn on top of that
grid (odd rows half a bead to the right); it never changes the grid's dimensions. The silver 1.5 mm
seed beads sit between the large beads and are structure, not pattern colour, so they are not in the
palette.

Bead size: **6 mm** for both the pearls and the green faceted beads — the video's own diagram says
so («6mm light green faceted beads», «6mm white pearl»). Earlier this file said 4 mm as an estimate;
that estimate is corrected here.

## حلق شيفرون وإسورة عريضة — what is counted and what is not

Both come from the red-and-gold video (`video-fb68d99a`), where the pieces are only shown **worn**,
at an angle, with no working diagram. So the shape is a proposal and every number is **تقدير**:
the chevron earring is 7 beads across at its widest and 8 rows deep (56 beads), the wide bracelet is
13 beads across and 60 rows around the wrist (780 beads). The colours follow the video's own
families: burgundy `#6E2233`, gold `#C9A227`, cream `#F6EFD9`, on 2 mm beads (تقدير). When a flat
photo or a counted frame arrives, these numbers get replaced and the «تقدير» mark comes off.

The chevron is drawn as nested Vs: a gold rim along the top edge (the hook end) and gold arms with a
cream lining, on burgundy. The bracelet is peyote: gold along both edges, a gold band every ten rows,
and a diamond with a cream halo repeating around the band.

## مرحلة ب — ثلاث قطع من تصميمنا

حلق هلال، تشوكر نجمة، إسورة موجة. القطع دي مش مبنية على أي قطعة من قطع أحمد ولا على باترون من
الفيديوهات: الشكل والرسم اتصمموا من الصفر بأسلوبه وألوانه (عنابي وذهبي وكريمي، غرزة طوب للحلق
وpeyote للتشوكر والإسورة). الفرق إن القطع السابقة كانت «إعادة بناء» لقطعه، ودول «تصميم جديد».

- **حلق هلال**: حلقة مفتوحة من ناحية، بحرف ذهبي من برّه وحشوة كريمي من جوّه، على ٤ مم.
- **تشوكر نجمة**: باند بعرض ١١ صف، بحرفين ذهبيين وخمس معيّنات ذهبية موزّعة كل ٣٤ خرزة حوالين الرقبة.
- **إسورة موجة**: موجة ذهبية بحشوة كريمي ماشية حوالين الإسورة، على أرضية عنابي.

## Pieces still to build

مفيش قطع فاضلة من قطع أحمد: الستة كلها بقت في الكتالوج، والثلاثة الأصلية كمان. الجاي 3D m2.

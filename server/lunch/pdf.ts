/*
===============================================================================
 Family Chalk Planner | Server | lunch/pdf.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     The picture out of a PDF menu. A scanned menu is a JPEG inside the PDF
     (a /DCTDecode image), so it's taken out as it is: no PDF library, and
     nothing in the PDF is ever run. A PDF that isn't built that way gives
     no picture.

 Used by:
     server/lunch/lunch.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------- //
// | The JPEGs inside | //
// --------------------- //
// Each object with /Filter /DCTDecode and a plain /Length: the bytes of    //
// its stream, which are the JPEG itself. Anything malformed is skipped.    //
export function picturesInPdf(pdf: Buffer): Buffer[] {
  const out: Buffer[] = [];
  const text = pdf.toString('latin1'); // one character a byte, so positions match the buffer
  if (!text.startsWith('%PDF')) return out;
  const DCT = /\/Filter\s*\/DCTDecode/g;
  for (let m = DCT.exec(text); m; m = DCT.exec(text)) {
    const dictStart = text.lastIndexOf('<<', m.index);
    const dictEnd = text.indexOf('>>', m.index);
    if (dictStart < 0 || dictEnd < 0) continue;
    const len = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(text.slice(dictStart, dictEnd));
    const stream = /^\s*stream\r?\n/.exec(text.slice(dictEnd + 2, dictEnd + 40));
    if (!len || !stream) continue;
    const from = dictEnd + 2 + stream[0].length;
    const to = from + Number(len[1]);
    if (to > pdf.length) continue;
    const jpg = pdf.subarray(from, to);
    if (jpg[0] === 0xff && jpg[1] === 0xd8) out.push(Buffer.from(jpg));
  }
  return out;
}

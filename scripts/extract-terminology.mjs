import fs from 'node:fs';
import path from 'node:path';

const threadPath = process.argv[2];
const outDir = path.resolve('src/anatomy/data');

const raw = fs.readFileSync(threadPath, 'utf8');
const data = JSON.parse(raw);
const comment = data.find((entry) => entry.content.includes('structureId,catalog,side'));

if (!comment) {
  throw new Error('terminology comment not found');
}

const marker = '`csv\n';
const start = comment.content.indexOf(marker);

if (start === -1) {
  throw new Error('csv block not found');
}

const csvStart = start + marker.length;
const csvEnd = comment.content.lastIndexOf('`');

if (csvEnd <= csvStart) {
  throw new Error('csv block end not found');
}

const csv = comment.content.slice(csvStart, csvEnd).replace(/\r\n/g, '\n');

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'structure-terminology.csv'), csv, 'utf8');

const meshClasses = ['独立网格', '合并项', '缺项', '待核验', '本轮范围外'];

function parseRow(line) {
  for (const meshClass of meshClasses) {
    const marker = `,${meshClass},`;
    const index = line.indexOf(marker);

    if (index === -1) {
      continue;
    }

    const prefix = line.slice(0, index);
    const tail = line.slice(index + marker.length);
    const prefixParts = prefix.split(',');
    const tailParts = tail.split(',');
    const nameParts = prefixParts.slice(5);
    const alias = nameParts.pop() ?? '';
    const nameZh = nameParts.pop() ?? '';

    return {
      structureId: prefixParts[0] ?? '',
      catalog: prefixParts[1] ?? '',
      side: prefixParts[2] ?? '',
      kind: prefixParts[3] ?? '',
      region: prefixParts[4] ?? '',
      nameEn: nameParts.join(','),
      nameZh,
      alias,
      meshClass,
      inMuscleCatalog: tailParts[0] === 'true',
      review: tailParts[1] ?? '',
      notes: tailParts.slice(2).join(','),
    };
  }

  return null;
}

const lines = csv.trim().split('\n');
const rows = lines.slice(1).map(parseRow).filter((row) => row !== null && row.structureId);
const muscleRows = rows.filter((row) => row.inMuscleCatalog);

fs.writeFileSync(path.join(outDir, 'structure-terminology.json'), JSON.stringify(rows, null, 2), 'utf8');

console.log(
  `wrote ${rows.length} parsed rows (${muscleRows.length} inMuscleCatalog) to csv and json`,
);
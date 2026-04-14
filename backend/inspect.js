const XLSX = require('xlsx');
const path = require('path');

// Inspect the structure of an Excel file
const filePath = path.join(__dirname, '../dataset/Rdir_2011_27_MAHARASHTRA.xls');
const workbook = XLSX.readFile(filePath);

console.log('Sheets:', workbook.SheetNames);

const sheet = workbook.Sheets[workbook.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

console.log('First 10 rows:');
data.slice(0, 10).forEach((row, i) => {
  console.log(`${i}:`, row);
});
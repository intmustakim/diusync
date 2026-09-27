const XLSX = require('xlsx');

const filePath = 'C:\\Users\\nursa\\Downloads\\CLASS ROIUTINE\\f&b Class Routine Fall- 2026 (2).xlsx';

try {
  const workbook = XLSX.readFile(filePath);
  console.log('Sheets:', workbook.SheetNames);
  
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  
  const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  console.log('--- First 20 rows of first sheet ---');
  json.slice(0, 20).forEach(row => {
    console.log(JSON.stringify(row));
  });
} catch (e) {
  console.error('Error reading excel file:', e);
}

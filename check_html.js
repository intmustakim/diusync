const fetch = require('node-fetch');

async function check() {
  const res = await fetch("https://faculty.daffodilvarsity.edu.bd/teachers/swe");
  const html = await res.text();
  const fs = require('fs');
  fs.writeFileSync('swe.html', html);
  console.log("Done");
}
check();

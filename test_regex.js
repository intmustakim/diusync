const testStrings = [
  "0311-111, Microeconomics,CT: DSAK Sec:4A",
  "0415-112, Business Communication,CT: FM   Sec:4A",
  "0611-107, ICT in Business Application, CT: SC Sec:5B",
  "0413-105, Principles of Management CT: RTM  Sec:5A",
  "0231-101 English Reading,Writing and Speaking Skill and Presentation,CT: PS, Sec:6B",
  "0541-201, Business Mathematics,CT: AA Sec:3B, "
];

testStrings.forEach(str => {
  const match = str.match(/^([\w\d-]+)[\s,]+(.*?)(?:,?\s*CT:\s*([A-Za-z\s]+?))?(?:,?\s*Sec:\s*([0-9A-Za-z]+))?\s*,?\s*$/);
  if (match) {
    console.log({
      original: str,
      code: match[1],
      name: match[2].trim().replace(/,$/, ''),
      teacher: match[3]?.trim(),
      section: match[4]?.trim()
    });
  } else {
    console.log("FAILED TO MATCH:", str);
  }
});

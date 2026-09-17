const fs = require('fs');
const { detectConflicts } = require('./src/lib/routine-build');

const output = JSON.parse(fs.readFileSync('parser_engine/output.json', 'utf8'));
const classes = output.preview_data.filter(c => c.status === "PARSED");

const mappedClasses = classes.map(c => ({
    id: c.id,
    day: c.day,
    startTime: c.startTime,
    endTime: c.endTime,
    batch: c.batch,
    section: c.section,
    labSection: c.labSection || null,
    courseCode: c.courseCode,
    facultyCode: c.facultyCode || null,
    room: c.room || null,
    confidence: 1,
    status: 'approved'
}));

const conflicts = detectConflicts(mappedClasses);
console.log(`Total frontend conflicts: ${conflicts.length}`);
if (conflicts.length > 0) {
    for (let i = 0; i < Math.min(10, conflicts.length); i++) {
        console.log(`- ${conflicts[i].reason}: ${conflicts[i].a.courseCode} vs ${conflicts[i].b.courseCode} (${conflicts[i].label})`);
    }
}

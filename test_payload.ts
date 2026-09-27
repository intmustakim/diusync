import { buildDraft, draftToVersionPayload } from './src/lib/routine-build';

const aiResult = {
  classes: [
    {
      batch: "00",
      section: "A",
      day: "Saturday",
      startTime: "10:00",
      endTime: "11:30",
      courseCode: "FNB101",
      facultyCode: "JDA",
      room: "101",
      confidence: 0.95
    }
  ]
};

const draft = buildDraft([aiResult as any]);
console.log("Draft classes:", JSON.stringify(draft.classes, null, 2));

const payload = draftToVersionPayload(draft.classes);
console.log("Payload:", JSON.stringify(payload, null, 2));

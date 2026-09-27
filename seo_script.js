const fs = require('fs');
const path = require('path');

const pages = {
  'src/app/about': { title: 'About Us', desc: 'Learn about the DIUSync project, our amazing contributors, and guidance mentors.' },
  'src/app/routine-matcher': { title: 'Routine Matcher', desc: 'Find common free times across multiple sections or teachers for group study or meetings at DIU.' },
  'src/app/empty-rooms': { title: 'Find Empty Rooms', desc: 'Search and find available empty classrooms at Daffodil International University for self-study or meetings.' },
  'src/app/attendance': { title: 'Attendance Tracker', desc: 'Track and manage your academic attendance percentage easily.' },
  'src/app/blood-donors': { title: 'Blood Donors Directory', desc: 'Connect with voluntary blood donors across the DIU campus.' },
  'src/app/cgpa': { title: 'CGPA Calculator', desc: 'Accurately calculate your current semester GPA and cumulative CGPA based on the DIU grading system.' },
  'src/app/notes': { title: 'Academic Notes & Resources', desc: 'Access and share academic notes, suggestions, and resources for DIU courses.' },
  'src/app/batches': { title: 'Department Batches', desc: 'Browse all department batches and view their specific class routines.' },
  'src/app/custom-routine': { title: 'Custom Routine Builder', desc: 'Build your personalized class routine by combining courses from different sections or batches.' },
  'src/app/faculty': { title: 'Faculty Directory', desc: 'Browse the complete directory of faculty members and their counseling schedules at DIU.' },
  'src/app/registered-courses': { title: 'Registered Courses', desc: 'Import and view routines based on your specifically registered courses from the student portal.' }
};

for (const [dir, meta] of Object.entries(pages)) {
  const layoutPath = path.join(dir, 'layout.tsx');
  if (!fs.existsSync(layoutPath) && fs.existsSync(dir)) {
    const content = `import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "${meta.title}",
  description: "${meta.desc}",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
`;
    fs.writeFileSync(layoutPath, content);
    console.log('Created layout.tsx for', dir);
  } else {
    console.log('Skipped or already exists:', dir);
  }
}

let rootLayout = fs.readFileSync('src/app/layout.tsx', 'utf8');
rootLayout = rootLayout.replace(/"name": "DIUSync"/g, '"name": "DIU Sync"');
fs.writeFileSync('src/app/layout.tsx', rootLayout);
console.log('Updated root layout organization name');

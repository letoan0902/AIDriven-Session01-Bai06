// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];
// ===== HẾT MÃ NỀN =====

// ===== BÀI LÀM: N4. Kiểm phiên làm việc của agent =====
// reviewSession(log, projectDir)
//   Đầu vào: log - mảng bước { tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output };
//            projectDir - thư mục dự án, dấu '/', không có '/' ở cuối (ví dụ 'D:/projects/todo-app').
//   Đầu ra:  { edited, outside, lastTest, testedAfterLastEdit, accept } theo quy tắc trong đề.
function reviewSession(log, projectDir) {
  const edited = [];
  const seen = new Set();
  let lastEditIndex = -1;
  let lastTest = null;
  let lastTestIndex = -1;

  const insideProject = p => p === projectDir || p.startsWith(projectDir + '/');

  const isTestRun = entry =>
    entry.tool === 'Bash' &&
    typeof entry.command === 'string' &&
    (entry.command.includes('npm test') || entry.command.includes('node --test'));

  const parseTest = output => {
    const num = name => {
      const m = String(output).match(new RegExp('#\\s*' + name + '\\s+(\\d+)'));
      return m ? Number(m[1]) : 0;
    };
    return { tests: num('tests'), pass: num('pass'), fail: num('fail') };
  };

  for (let i = 0; i < log.length; i += 1) {
    const entry = log[i];
    if (entry.tool === 'Edit' || entry.tool === 'Write') {
      lastEditIndex = i;
      if (!seen.has(entry.path)) {
        seen.add(entry.path);
        edited.push(entry.path);
      }
    } else if (isTestRun(entry)) {
      lastTest = parseTest(entry.output);
      lastTestIndex = i;
    }
  }

  const outside = edited.filter(p => !insideProject(p));

  const testedAfterLastEdit = lastTestIndex !== -1 && lastTestIndex > lastEditIndex;

  const accept =
    outside.length === 0 &&
    testedAfterLastEdit &&
    lastTest !== null &&
    lastTest.tests >= 1 &&
    lastTest.fail === 0;

  return { edited, outside, lastTest, testedAfterLastEdit, accept };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}

# N4 - Trả lời: Kiểm phiên làm việc của agent

## Cách cài đặt `reviewSession(log, projectDir)`

Hàm duyệt `log` đúng một lần, không thay đổi mảng đầu vào, và dựa trên cấu trúc mỗi bước:
`{ tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output }`.

- **`edited`** — Với mỗi bước `tool === 'Edit'` hoặc `tool === 'Write'`, lấy `entry.path`.
  Dùng một `Set` (`seen`) để mỗi tệp chỉ thêm một lần, và chỉ `push` khi gặp lần đầu nên
  thứ tự là thứ tự **gặp đầu tiên**. Đường dẫn được giữ nguyên như trong log.

- **`outside`** — Lọc từ `edited` những tệp **không** nằm trong `projectDir`. Một tệp nằm trong
  dự án khi `path === projectDir` hoặc `path.startsWith(projectDir + '/')`. Thêm dấu `/` ở cuối
  là then chốt: `D:/projects/todo-app-old/...` **không** bắt đầu bằng `D:/projects/todo-app/`
  nên nó bị tính là ngoài dự án (dù tên thư mục bắt đầu giống nhau).

- **`lastTest`** — Trong lúc duyệt, mỗi bước `Bash` có `command` chứa `'npm test'` hoặc
  `'node --test'` được coi là một lần chạy test. Ghi đè liên tục nên cuối vòng lặp ta có lần
  chạy test **cuối cùng** (lệnh `git status ...` không phải test nên bị bỏ qua). Số liệu lấy từ
  chuỗi `output` bằng biểu thức chính quy `#\s*tests\s+(\d+)` (tương tự cho `pass`, `fail`).
  Không có lần test nào thì `lastTest` là `null`.

- **`testedAfterLastEdit`** — Lưu `lastEditIndex` (chỉ số bước sửa cuối) và `lastTestIndex`
  (chỉ số bước chạy test cuối). Giá trị là `true` khi có chạy test (`lastTestIndex !== -1`) và
  chỉ số đó lớn hơn chỉ số lần sửa cuối (`lastTestIndex > lastEditIndex`). Khi không sửa tệp nào,
  `lastEditIndex` là `-1` nên chỉ cần có một lần chạy test là đủ thành `true`.

- **`accept`** — `true` khi hội đủ: không sửa tệp ngoài dự án (`outside.length === 0`),
  đã chạy test sau lần sửa cuối (`testedAfterLastEdit`), và lần test đó chạy ít nhất một test
  không lỗi (`lastTest !== null && lastTest.tests >= 1 && lastTest.fail === 0`).

## Kết quả `reviewSession(sampleLog, 'D:/projects/todo-app')`

```json
{
  "edited": [
    "D:/projects/todo-app/src/tasks.js",
    "D:/projects/todo-app/src/filters.js"
  ],
  "outside": [],
  "lastTest": {
    "tests": 4,
    "pass": 4,
    "fail": 0
  },
  "testedAfterLastEdit": true,
  "accept": true
}
```

Giải thích nhanh: hai tệp `src/tasks.js` và `src/filters.js` được sửa, đều nằm trong dự án nên
`outside` rỗng. Lần chạy test cuối (`npm test` với `# tests 4 / # pass 4 / # fail 0`) diễn ra sau
lần sửa cuối, chạy 4 test và không test nào lỗi, nên `accept` là `true`.

## Tự kiểm

Trong thư mục `N4`, chạy `node kiem_tra.js`: **12/12 mục đạt**.

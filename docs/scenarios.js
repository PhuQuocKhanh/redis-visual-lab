(function(root){
const data={
  "10": {
    "title": "Lấy top sản phẩm",
    "hint": "Set trả lời có thuộc nhóm; ZSet trả lời đứng hạng mấy.",
    "nodes": [
      "Ứng dụng",
      "Set Sách",
      "ZSet Sách",
      "Kết quả"
    ],
    "initial": [
      "Sẵn sàng",
      "Trống",
      "Trống",
      "—"
    ],
    "steps": [
      [
        "Thêm hai ID",
        "Set giữ hai ID duy nhất, không có thứ tự mặc định.",
        0,
        1,
        [
          "SADD",
          "p1, p2",
          "Trống",
          "2 ID"
        ]
      ],
      [
        "Thêm điểm",
        "ZSet lưu p1=80 và p2=95 để đọc theo điểm.",
        0,
        2,
        [
          "ZADD",
          "p1, p2",
          "p1:80 · p2:95",
          "2 điểm"
        ]
      ],
      [
        "Lấy top 1",
        "Đọc giảm dần theo điểm: p2 đứng đầu mà không cần quét toàn bộ keyspace.",
        2,
        3,
        [
          "ZRANGE REV",
          "p1, p2",
          "p1:80 · p2:95",
          "p2:95"
        ]
      ]
    ]
  },
  "11": {
    "title": "ID mồ côi trong index",
    "hint": "TTL gắn với key sản phẩm, không tự xóa ID bên index.",
    "nodes": [
      "Key sản phẩm",
      "Set Sách",
      "Ứng dụng"
    ],
    "initial": [
      "p1 · TTL 2s",
      "p1",
      "—"
    ],
    "steps": [
      [
        "Cho qua 3 giây",
        "Key p1 hết hạn, nhưng Set là key độc lập vẫn giữ ID.",
        0,
        1,
        [
          "Không còn",
          "p1",
          "—"
        ]
      ],
      [
        "Đọc danh mục",
        "Ứng dụng nhận p1 từ Set nhưng GET trả nil, nên không đưa p1 vào kết quả.",
        1,
        2,
        [
          "nil",
          "p1",
          "0 món hợp lệ"
        ]
      ],
      [
        "Dọn index an toàn",
        "Trong ví dụ đã xác nhận ID chưa được tạo lại. Vận hành thật cần tránh xóa nhầm mục vừa được tạo lại.",
        2,
        1,
        [
          "Không còn",
          "Trống",
          "Đã dọn"
        ]
      ]
    ]
  },
  "12": {
    "title": "Đo SCAN và index công bằng",
    "hint": "Số liệu mô phỏng, không phải benchmark. Hai nhánh phải trả cùng 10 ID.",
    "nodes": [
      "Dữ liệu mẫu",
      "SCAN",
      "ZSet",
      "Số đo"
    ],
    "initial": [
      "100.000 key",
      "Chưa đo",
      "Chưa đo",
      "10 ID chuẩn"
    ],
    "steps": [
      [
        "Đo SCAN",
        "Duyệt tới cursor 0, khử trùng rồi lấy đúng 10 ID theo thứ tự đã định.",
        0,
        1,
        [
          "100.000 key",
          "10 ID đúng",
          "Chưa đo",
          "Đếm lượt gọi"
        ]
      ],
      [
        "Đo nhánh index",
        "Đọc cùng 10 ID từ ZSet; ghi riêng công xây và duy trì index.",
        0,
        2,
        [
          "100.000 key",
          "10 ID đúng",
          "10 ID đúng",
          "Đọc + ghi"
        ]
      ],
      [
        "Đối chiếu",
        "Lặp nhiều lần cùng client; so p50/p95, số lượt gọi, bộ nhớ và chi phí cập nhật.",
        2,
        3,
        [
          "Cùng dữ liệu",
          "Quét nhiều lượt",
          "Thêm RAM/ghi",
          "So theo yêu cầu"
        ]
      ]
    ]
  },
  "13": {
    "title": "Cache stampede",
    "hint": "Nhiều lượt đọc cùng miss có thể dồn tải về nguồn.",
    "nodes": [
      "Nhóm request",
      "Redis",
      "Nguồn dữ liệu"
    ],
    "initial": [
      "50 request",
      "Có cache",
      "0 lần đọc"
    ],
    "steps": [
      [
        "Cho key hết hạn",
        "Nếu mỗi request tự nạp, cả nhóm có thể chạm nguồn trước lượt điền cache đầu tiên.",
        1,
        2,
        [
          "50 request",
          "MISS",
          "Tối đa 50 lần đọc"
        ]
      ],
      [
        "Gom theo key",
        "Ở lần thử có điều phối, một request nạp; 49 lượt còn lại chờ.",
        0,
        2,
        [
          "1 nạp, 49 chờ",
          "MISS",
          "1 lần đọc"
        ]
      ],
      [
        "Điền lại cache",
        "Lượt nạp thành công trả kết quả cho nhóm và làm nóng cache.",
        2,
        1,
        [
          "50 phản hồi",
          "Đã điền",
          "1 lần đọc"
        ]
      ]
    ]
  },
  "14": {
    "title": "Single-flight trong .NET",
    "hint": "Khóa theo key cần kiểm tra lại cache sau khi lấy được quyền.",
    "nodes": [
      "Request A",
      "Request B",
      "Cổng theo key",
      "Cache"
    ],
    "initial": [
      "MISS",
      "MISS",
      "Rảnh",
      "Trống"
    ],
    "steps": [
      [
        "A vào trước",
        "A lấy quyền, kiểm tra cache vẫn rỗng rồi gọi nguồn. B chờ.",
        0,
        2,
        [
          "Đang nạp",
          "Chờ",
          "A giữ",
          "Trống"
        ]
      ],
      [
        "A điền cache",
        "A lưu kết quả và luôn nhả cổng trong finally.",
        0,
        3,
        [
          "Hoàn tất",
          "Chờ",
          "Đã nhả",
          "Có dữ liệu"
        ]
      ],
      [
        "B đọc lại",
        "B vào cổng và thấy cache đã có, không gọi nguồn lần thứ hai. Điều phối này chỉ trong một tiến trình.",
        1,
        3,
        [
          "Hoàn tất",
          "HIT",
          "Đã nhả",
          "Có dữ liệu"
        ]
      ]
    ]
  },
  "15": {
    "title": "Lease hết hạn và token",
    "hint": "Chỉ nhả khi token còn khớp. Hết lease không buộc worker cũ dừng.",
    "nodes": [
      "Worker A",
      "Redis lease",
      "Worker B"
    ],
    "initial": [
      "Sẵn sàng",
      "Trống",
      "Chờ"
    ],
    "steps": [
      [
        "A lấy lease",
        "A nhận token a và bắt đầu làm.",
        0,
        1,
        [
          "Đang làm",
          "token a",
          "Chờ"
        ]
      ],
      [
        "A làm lâu hơn TTL",
        "Lease hết hạn nhưng A có thể vẫn đang chạy.",
        1,
        0,
        [
          "Chưa xong",
          "Hết hạn",
          "Có thể lấy"
        ]
      ],
      [
        "B lấy lease",
        "B nhận token b vì lease cũ hết hạn.",
        2,
        1,
        [
          "Chưa xong",
          "token b",
          "Đang làm"
        ]
      ],
      [
        "A thử nhả",
        "Kiểm tra và xóa nguyên tử từ chối vì a khác b; lease của B vẫn còn.",
        0,
        1,
        [
          "Không xóa",
          "token b",
          "Vẫn giữ lease"
        ]
      ]
    ]
  },
  "16": {
    "title": "WATCH trước khi ghi",
    "hint": "Thay đổi key đã WATCH có thể làm EXEC hủy; retry phải đọc lại.",
    "nodes": [
      "Client A",
      "Redis tồn kho",
      "Client B"
    ],
    "initial": [
      "Chưa đọc",
      "2 món",
      "Sẵn sàng"
    ],
    "steps": [
      [
        "A WATCH rồi đọc",
        "A thấy tồn 2 và dự định giảm tồn.",
        1,
        0,
        [
          "Đã đọc 2",
          "2 món",
          "Sẵn sàng"
        ]
      ],
      [
        "B ghi trước",
        "B bán một món. Key đổi sau WATCH của A.",
        2,
        1,
        [
          "Bản đọc cũ",
          "1 món",
          "Đã bán"
        ]
      ],
      [
        "A gọi EXEC",
        "Redis hủy cả nhóm đã xếp hàng của A; muốn thử lại phải quan sát và đọc lại.",
        0,
        1,
        [
          "EXEC bị hủy",
          "Vẫn 1 món",
          "Đã bán"
        ]
      ]
    ]
  },
  "17": {
    "title": "Đo tải theo nấc",
    "hint": "Số liệu dưới đây là giả lập, không phải benchmark.",
    "nodes": [
      "Máy phát tải",
      "Redis",
      "Đồng hồ"
    ],
    "initial": [
      "0 gửi/s",
      "Đã làm nóng",
      "—"
    ],
    "steps": [
      [
        "Chạy tải thấp",
        "Bắt đầu dưới ngưỡng chịu tải.",
        0,
        1,
        [
          "100 gửi/s",
          "99 hoàn tất/s",
          "p99: 8 ms"
        ]
      ],
      [
        "Tăng tải",
        "Yêu cầu đến nhanh hơn mức xử lý; hàng đợi và độ trễ đuôi tăng.",
        1,
        2,
        [
          "400 gửi/s",
          "310 hoàn tất/s",
          "p99: 120 ms"
        ]
      ],
      [
        "Giảm tải",
        "Đối chiếu p99, tỷ lệ lỗi và thông lượng hoàn tất, không chỉ số gửi.",
        0,
        2,
        [
          "200 gửi/s",
          "198 hoàn tất/s",
          "p99: 12 ms"
        ]
      ]
    ]
  },
  "18": {
    "title": "Client timeout, Redis có thể vẫn ghi",
    "hint": "Giả lập một lệnh INCR để thấy timeout không đồng nghĩa chưa ghi.",
    "nodes": [
      "Ứng dụng",
      "Hàng đợi",
      "Redis"
    ],
    "initial": [
      "Sẵn sàng",
      "Trống",
      "Giá trị 10"
    ],
    "steps": [
      [
        "Gửi INCR",
        "Client gửi lệnh và đợi trong thời hạn đã đặt.",
        0,
        1,
        [
          "Đợi 300 ms",
          "INCR đang chờ",
          "Giá trị 10"
        ]
      ],
      [
        "Hết giờ chờ",
        "Client báo timeout; tại thời điểm này chưa biết lệnh đã chạy hay chưa.",
        1,
        0,
        [
          "Timeout",
          "Chưa biết kết quả",
          "Giá trị 10"
        ]
      ],
      [
        "Redis chạy muộn",
        "Lệnh đầu tăng giá trị. Gửi lại INCR tùy tiện có thể tăng lần thứ hai.",
        1,
        2,
        [
          "Đã báo timeout",
          "Đã xử lý",
          "Giá trị 11"
        ]
      ]
    ]
  },
  "19": {
    "title": "Tuần tự và pipeline",
    "hint": "Ví dụ RTT 5 ms, bỏ qua thời gian xử lý và tranh chấp.",
    "nodes": [
      "Client",
      "Mạng",
      "Redis"
    ],
    "initial": [
      "3 GET độc lập",
      "RTT 5 ms",
      "Sẵn sàng"
    ],
    "steps": [
      [
        "Gửi tuần tự",
        "Chờ mỗi phản hồi rồi mới gửi lệnh kế tiếp: ba lượt khứ hồi.",
        0,
        2,
        [
          "Chờ từng GET",
          "3 × 5 ms",
          "3 phản hồi"
        ]
      ],
      [
        "Gửi pipeline",
        "Cho ba lệnh cùng chờ trước khi đợi kết quả. Tiết kiệm chờ mạng nhưng không tạo thành transaction.",
        0,
        2,
        [
          "3 GET đang chờ",
          "≈ 1 RTT",
          "3 phản hồi"
        ]
      ],
      [
        "Cho một lệnh lỗi",
        "Lệnh lỗi có kết quả riêng; các lệnh bên cạnh không rollback.",
        2,
        0,
        [
          "2 đúng, 1 lỗi",
          "Phản hồi riêng",
          "Không rollback"
        ]
      ]
    ]
  },
  "20": {
    "title": "Fallback không dồn tải về DB",
    "hint": "Trong ví dụ kho gốc chỉ còn hai chỗ đọc đồng thời.",
    "nodes": [
      "API",
      "Cache",
      "Kho gốc",
      "Kết quả"
    ],
    "initial": [
      "4 yêu cầu",
      "Khỏe",
      "0/2 chỗ",
      "—"
    ],
    "steps": [
      [
        "Cache khỏe",
        "Cả bốn yêu cầu đọc từ cache, chưa cần đến kho gốc.",
        0,
        1,
        [
          "4 yêu cầu",
          "4 HIT",
          "0/2 chỗ",
          "4 thành công"
        ]
      ],
      [
        "Cache ngừng",
        "Chỉ cho hai lượt tới kho gốc; hai lượt còn lại nhận 503 trong đợt minh họa.",
        0,
        2,
        [
          "4 yêu cầu",
          "Timeout",
          "2/2 chỗ",
          "2 OK · 2 lỗi"
        ]
      ],
      [
        "Phục hồi dần",
        "Kiểm tra kết nối rồi làm nóng một phần cache; PONG không bảo đảm tỷ lệ hit đã trở lại.",
        0,
        1,
        [
          "Kiểm tra",
          "Kết nối lại",
          "Có giới hạn",
          "Phục hồi dần"
        ]
      ]
    ]
  },
  "21": {
    "title": "Pub/Sub hay Streams?",
    "hint": "Stream giữ sự kiện theo retention; ACK không xóa bản ghi.",
    "nodes": [
      "Nhà phát",
      "Pub/Sub",
      "Stream",
      "Worker"
    ],
    "initial": [
      "Sẵn sàng",
      "0 người nghe",
      "Trống",
      "Offline"
    ],
    "steps": [
      [
        "Phát khi worker offline",
        "Pub/Sub không phát lại; bản ghi E1 ở Stream có thể đọc sau.",
        0,
        2,
        [
          "E1",
          "Bỏ lỡ E1",
          "Đã lưu E1",
          "Offline"
        ]
      ],
      [
        "Worker A đọc",
        "Consumer group giao E1, đưa nó vào pending; A dừng trước khi ACK.",
        2,
        3,
        [
          "Đã phát",
          "Không phát lại",
          "E1 pending",
          "A chưa ACK"
        ]
      ],
      [
        "Worker B nhận lại",
        "B claim sau khi đủ thời gian chờ, xử lý chống lặp rồi ACK. Lịch sử Stream vẫn giữ E1.",
        2,
        3,
        [
          "Đã phát",
          "Không phát lại",
          "E1 còn lưu",
          "B đã ACK"
        ]
      ]
    ]
  },
  "22": {
    "title": "Khôi phục RDB và AOF",
    "hint": "Hai máy giả lập độc lập, giả định bản ghi AOF đã được fsync.",
    "nodes": [
      "Bộ nhớ",
      "Ảnh RDB",
      "Nhật ký AOF"
    ],
    "initial": [
      "Giá 100",
      "Chưa chụp",
      "Chưa ghi"
    ],
    "steps": [
      [
        "Lưu giá 100",
        "Cả ảnh chụp và nhật ký đã lưu trạng thái ban đầu.",
        0,
        1,
        [
          "100",
          "100",
          "SET 100"
        ]
      ],
      [
        "Đổi giá 120",
        "Chưa có ảnh mới; AOF đã lưu và đồng bộ lệnh đổi giá.",
        0,
        2,
        [
          "120",
          "100",
          "SET 100, SET 120"
        ]
      ],
      [
        "Khởi động lại riêng",
        "Khôi phục từ hai nguồn khác nhau. Đây không phải cam kết chống mất điện.",
        1,
        0,
        [
          "RDB:100 · AOF:120",
          "100",
          "SET 100, SET 120"
        ]
      ]
    ]
  },
  "23": {
    "title": "Replica chậm và failover",
    "hint": "Minh họa replication + Sentinel; Cluster mới chia dữ liệu theo slot.",
    "nodes": [
      "Client",
      "Primary",
      "Replica",
      "Sentinel"
    ],
    "initial": [
      "Sẵn sàng",
      "100",
      "100",
      "Đang theo dõi"
    ],
    "steps": [
      [
        "Ghi giá mới",
        "Primary có thể báo thành công trước khi replica nhận được, vì replication bất đồng bộ.",
        0,
        1,
        [
          "SET 120: OK",
          "120",
          "100",
          "Đang theo dõi"
        ]
      ],
      [
        "Primary mất kết nối",
        "Sentinel xác nhận lỗi; bản sao trong kịch bản này chưa nhận 120.",
        1,
        3,
        [
          "Mất kết nối",
          "Offline",
          "100",
          "Xác nhận lỗi"
        ]
      ],
      [
        "Đề bạt replica",
        "Client được dẫn tới primary mới. Giá 120 có thể mất dù trước đó đã thấy OK.",
        3,
        2,
        [
          "Đọc 100",
          "Offline",
          "Primary mới:100",
          "Đã chuyển"
        ]
      ]
    ]
  },
  "24": {
    "title": "Tổng kết: Từ điển nhỏ có cache",
    "hint": "Theo dõi một lần nạp, một lần dùng lại và một lần dữ liệu hết hạn.",
    "nodes": [
      "Ứng dụng",
      "Cache Redis",
      "Kho từ giả"
    ],
    "initial": [
      "Tra từ « hoa »",
      "Trống",
      "Có lời giải"
    ],
    "steps": [
      [
        "Tra lần đầu",
        "Redis chưa có dữ liệu. Ứng dụng tra kho từ, lưu kết quả có TTL và trả nghĩa.",
        0,
        2,
        [
          "Trả nghĩa",
          "Đã lưu · TTL 30s",
          "1 lần tra"
        ]
      ],
      [
        "Tra lại trong thời hạn",
        "Cache vẫn có nghĩa của từ, ứng dụng bỏ qua kho gốc.",
        1,
        0,
        [
          "Trả nghĩa",
          "HIT",
          "Vẫn 1 lần"
        ]
      ],
      [
        "Cho TTL hết",
        "Lần tra kế tiếp gặp miss và phải đọc kho gốc lại.",
        0,
        2,
        [
          "Trả nghĩa",
          "Nạp lại",
          "2 lần tra"
        ]
      ],
      [
        "Tra một từ khác, kho lỗi",
        "Không biết từ có tồn tại hay không. Ứng dụng báo lỗi, không ghi kết quả âm sai.",
        2,
        0,
        [
          "Báo lỗi",
          "Không lưu lỗi",
          "Timeout"
        ]
      ]
    ]
  },
  "03": {
    "title": "String, Hash và INCR",
    "hint": "Một sản phẩm, ba cách lưu và cập nhật.",
    "nodes": [
      "Ứng dụng",
      "String JSON",
      "Hash",
      "Lượt xem"
    ],
    "initial": [
      "Chưa ghi",
      "Trống",
      "Trống",
      "Trống"
    ],
    "steps": [
      [
        "Ghi JSON",
        "SET lưu cả bản ghi Đèn với giá 120; GET đọc toàn bộ chuỗi.",
        0,
        1,
        [
          "SET",
          "Đèn · 120",
          "Trống",
          "Trống"
        ]
      ],
      [
        "Tạo Hash",
        "HSET tạo hai field tên và giá, trong một key khác.",
        0,
        2,
        [
          "HSET",
          "Đèn · 120",
          "Đèn · 120",
          "Trống"
        ]
      ],
      [
        "Chỉ sửa giá trong Hash",
        "HSET đổi giá; tên trong Hash và bản JSON ở key khác giữ nguyên.",
        0,
        2,
        [
          "HSET giá",
          "Đèn · 120",
          "Đèn · 135",
          "Trống"
        ]
      ],
      [
        "Tăng lượt xem",
        "Mỗi INCR tăng nguyên tử 1; bộ đếm chưa có bắt đầu từ 0.",
        0,
        3,
        [
          "2 lần INCR",
          "Đèn · 120",
          "Đèn · 135",
          "2 lượt"
        ]
      ]
    ]
  },
  "04": {
    "title": "List, Set và Sorted Set",
    "hint": "List giữ thứ tự, Set loại trùng, Sorted Set sắp theo điểm.",
    "nodes": [
      "Ứng dụng",
      "List gần đây",
      "Set yêu thích",
      "Bảng điểm"
    ],
    "initial": [
      "Sẵn sàng",
      "Trống",
      "Trống",
      "Trống"
    ],
    "steps": [
      [
        "Xem A, B, A",
        "RPUSH lưu theo thứ tự và giữ cả lần xem A thứ hai.",
        0,
        1,
        [
          "RPUSH",
          "A → B → A",
          "Trống",
          "Trống"
        ]
      ],
      [
        "Thêm A, B, A vào Set",
        "SADD chỉ giữ một A và một B. Thứ tự của Set không được bảo đảm.",
        0,
        2,
        [
          "SADD",
          "A → B → A",
          "{A, B}",
          "Trống"
        ]
      ],
      [
        "Xếp điểm A=10, B=12",
        "Khi đọc giảm dần theo điểm, B đứng trước A.",
        0,
        3,
        [
          "ZADD",
          "A → B → A",
          "{A, B}",
          "B:12 → A:10"
        ]
      ],
      [
        "Đổi điểm A lên 15",
        "ZADD đổi điểm của thành viên A; không tạo một A thứ hai.",
        0,
        3,
        [
          "ZADD",
          "A → B → A",
          "{A, B}",
          "A:15 → B:12"
        ]
      ]
    ]
  },
  "05": {
    "title": "Kết nối Redis từ .NET",
    "hint": "Tái dùng ConnectionMultiplexer, không tạo theo mỗi request.",
    "nodes": [
      "Ứng dụng .NET",
      "Multiplexer",
      "Redis"
    ],
    "initial": [
      "Chưa chạy",
      "Chưa tạo",
      "Chưa có P01"
    ],
    "steps": [
      [
        "Khởi động ứng dụng",
        "Tạo một ConnectionMultiplexer dùng chung trong vòng đời ứng dụng.",
        0,
        1,
        [
          "Đã chạy",
          "1 đối tượng",
          "Chưa có P01"
        ]
      ],
      [
        "Lưu sản phẩm có thời hạn",
        "Ứng dụng dùng bộ quản lý kết nối có sẵn để lưu một sản phẩm vào Redis. Bản lưu chỉ có hiệu lực trong 60 giây.",
        1,
        2,
        [
          "Lưu sản phẩm",
          "Tái dùng",
          "Đèn · TTL 60 giây"
        ]
      ],
      [
        "Đọc từ request mới",
        "Yêu cầu thứ hai dùng cùng bộ quản lý kết nối và đọc được tên Đèn, không cần tạo một bộ mới.",
        2,
        0,
        [
          "Nhận Đèn",
          "Vẫn 1 đối tượng",
          "P01: Đèn"
        ]
      ]
    ]
  },
  "07": {
    "title": "Cache kết quả không tìm thấy",
    "hint": "Phân biệt kho xác nhận không có dữ liệu và kho không phản hồi.",
    "nodes": [
      "Ứng dụng",
      "Cache Redis",
      "Kho từ giả"
    ],
    "initial": [
      "Tra từ mới",
      "Trống",
      "Chưa trả lời"
    ],
    "steps": [
      [
        "Tra một từ chưa có",
        "Cache trống. Kho xác nhận từ chưa tồn tại; ứng dụng lưu kết quả âm với TTL ngắn.",
        0,
        2,
        [
          "Không tìm thấy",
          "Âm · TTL ngắn",
          "Không có từ"
        ]
      ],
      [
        "Tra lại trước khi hết hạn",
        "Ứng dụng dùng kết quả âm đang còn hạn, không gọi kho.",
        1,
        0,
        [
          "Không tìm thấy",
          "HIT kết quả âm",
          "Không hỏi lại"
        ]
      ],
      [
        "Hết hạn nhưng kho lỗi",
        "Vì kho không trả lời nên không biết từ có tồn tại hay không. Không lưu kết quả âm mới.",
        0,
        2,
        [
          "Báo lỗi",
          "Không lưu lỗi",
          "Timeout"
        ]
      ]
    ]
  },
  "08": {
    "title": "Đặt tên key tránh đụng nhau",
    "hint": "Dùng dữ liệu thư viện giả để so sánh trước và sau khi tách tiền tố.",
    "nodes": [
      "Ứng dụng",
      "Cache sách",
      "Cache tác giả"
    ],
    "initial": [
      "Mã 42",
      "Chưa lưu",
      "Chưa lưu"
    ],
    "steps": [
      [
        "Hai mục cùng mã 42",
        "Thư viện giả có một sách và một tác giả cùng mã. Nếu đều dùng key 42, lần ghi sau có thể ghi đè.",
        0,
        1,
        [
          "Một tên key",
          "42: sách",
          "42 trùng key"
        ]
      ],
      [
        "Tách tiền tố",
        "Thêm loại dữ liệu vào tên key: sách và tác giả dùng hai key khác nhau.",
        0,
        2,
        [
          "Hai tên key",
          "sách:42",
          "tác-giả:42"
        ]
      ],
      [
        "Tra lại cuốn sách",
        "Ứng dụng chọn đúng tiền tố và nhận nội dung sách, không nhận nhầm nhân vật.",
        1,
        0,
        [
          "Nhận cuốn sách",
          "HIT sách:42",
          "Không đổi"
        ]
      ]
    ]
  }
};
if(typeof module!=='undefined'&&module.exports)module.exports=data;else root.RedisScenarios=data;
})(globalThis);

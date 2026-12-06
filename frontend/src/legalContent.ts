export type LegalPageKind = "terms" | "privacy";

type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  items?: Array<{ label: string; description: string }>;
  source?: { label: string; url: string };
};

type LegalDocument = {
  title: string;
  description: string;
  sections: LegalSection[];
};

export const contactEmail = "admin@foxlabs.id.vn";
export const legalUpdated = { date: "2026-12-06", label: "06 tháng 12, 2026" };

export const legalDocuments: Record<LegalPageKind, LegalDocument> = {
  terms: {
    title: "Điều khoản dịch vụ",
    description: "Quy định khi sử dụng FoxClass để quản lý lớp học, danh sách sinh viên và quỹ lớp.",
    sections: [
      {
        id: "pham-vi",
        title: "Phạm vi sử dụng",
        paragraphs: [
          "FoxClass Student Space do Nguyễn Phạm Quang Phương vận hành. Dịch vụ hỗ trợ ban cán sự và quản trị viên tổ chức lớp học, lưu thông tin sinh viên, theo dõi thu chi và xuất báo cáo.",
          "Khi đăng ký tài khoản, bạn xác nhận đã đọc và đồng ý với Điều khoản dịch vụ và Chính sách bảo mật. Sử dụng dịch vụ cho công việc quản lý lớp mà bạn có thẩm quyền thực hiện.",
        ],
      },
      {
        id: "tai-khoan",
        title: "Tài khoản và quyền truy cập",
        paragraphs: [
          "Cung cấp thông tin tài khoản chính xác và giữ riêng mật khẩu, mã xác minh và liên kết khôi phục. Nếu nghi ngờ người khác sử dụng tài khoản, hãy đổi mật khẩu và liên hệ người vận hành.",
          "Tài khoản ban cán sự truy cập lớp mình tạo hoặc được thêm vào. Quản trị viên có quyền quản lý lớp và tài khoản ban cán sự. Chỉ thêm người có nhiệm vụ phù hợp vào lớp và báo quản trị viên khi cần thu hồi quyền.",
          "FoxClass gửi email để xác minh địa chỉ, xác nhận đổi email hoặc khôi phục mật khẩu. Đổi email hoặc đổi hay đặt lại mật khẩu sẽ kết thúc các phiên đăng nhập trước đó.",
        ],
      },
      {
        id: "du-lieu-lop",
        title: "Hồ sơ sinh viên và tệp Excel",
        paragraphs: [
          "Chỉ nhập dữ liệu khi bạn có thẩm quyền và đã thực hiện thông báo, xin phép hoặc có căn cứ phù hợp theo quy định áp dụng. Hãy kiểm tra thông tin trước khi lưu hoặc nhập từ Excel và chỉ điền các trường thực sự cần thiết.",
          "Khi xuất Excel, hãy kiểm tra các cột được xuất trước khi chia sẻ. Tệp tải về có thể chứa thông tin nhận dạng sinh viên hoặc dữ liệu thu chi. Chỉ gửi tệp cho người có quyền và quản lý các bản sao đã tải xuống.",
        ],
      },
      {
        id: "quy-lop",
        title: "Quỹ lớp và đợt đóng quỹ",
        paragraphs: [
          "FoxClass ghi nhận các khoản thu, chi và trạng thái đóng quỹ do người quản lý cập nhật. Việc đánh dấu đã đóng ghi nhận một khoản thu trong sổ quỹ. Người quản lý cần đối chiếu số tiền thực nhận với sổ trước khi xác nhận hoặc xuất báo cáo.",
        ],
        items: [
          { label: "Tạo đợt đóng quỹ", description: "Chọn từng sinh viên hoặc chọn toàn bộ sinh viên trong lớp. Danh sách đã chọn xác định những người được theo dõi trong đợt." },
          { label: "Xóa khỏi đợt", description: "Chọn một hoặc nhiều sinh viên, xem lại danh sách rồi xác nhận. Tiến độ đợt được tính lại theo những người còn trong đợt. Khoản đã thu của người được xóa vẫn được giữ trong sổ quỹ." },
          { label: "Đối chiếu thay đổi", description: "Lịch sử giao dịch ghi nhận một số thao tác như sửa, xóa giao dịch và chuyển khoản đóng quỹ về trạng thái chưa đóng." },
        ],
      },
      {
        id: "su-dung-co-trach-nhiem",
        title: "Sử dụng có trách nhiệm",
        paragraphs: [
          "Không truy cập hoặc chia sẻ dữ liệu ngoài quyền được cấp, mạo danh người khác, làm sai lệch số liệu, phát tán nội dung gây hại hoặc can thiệp vào hoạt động của dịch vụ.",
          "Dịch vụ có thể gián đoạn trong thời gian bảo trì hoặc cập nhật. Phiên bản điều khoản mới nhất được đăng tại trang này. Dùng địa chỉ liên hệ bên dưới nếu cần hỗ trợ hoặc phát hiện sự cố.",
        ],
      },
    ],
  },
  privacy: {
    title: "Chính sách bảo mật",
    description: "Thông tin FoxClass xử lý, cách thông tin được dùng và cách gửi yêu cầu về dữ liệu cá nhân.",
    sections: [
      {
        id: "thong-tin-xu-ly",
        title: "Thông tin được xử lý",
        paragraphs: [
          "Nguyễn Phạm Quang Phương là người vận hành FoxClass. Dữ liệu có thể do bạn cung cấp, do người quản lý lớp nhập hoặc được tạo khi bạn sử dụng dịch vụ.",
        ],
        items: [
          { label: "Tài khoản", description: "Họ tên, tên đăng nhập, email, vai trò, trạng thái xác minh, thông tin phiên và dữ liệu xác minh hoặc khôi phục cần thiết. Mật khẩu được lưu dưới dạng mã băm." },
          { label: "Lớp và sinh viên", description: "Tên lớp, thành viên được cấp quyền, mã sinh viên, họ tên và ngày sinh. Hồ sơ có thể có thêm địa chỉ, số điện thoại, email, giới tính, dân tộc và chức vụ nếu được nhập." },
          { label: "Quỹ lớp", description: "Tên quỹ và đợt, số tiền, danh sách tham gia, tình trạng và ngày đóng, nội dung thu chi, người ghi nhận hoặc duyệt và lịch sử thay đổi giao dịch." },
          { label: "Trình duyệt", description: "Phiên đăng nhập và tùy chọn sáng hoặc tối được lưu trên trình duyệt. Đăng xuất sẽ xóa phiên khỏi trình duyệt đang dùng." },
        ],
      },
      {
        id: "muc-dich",
        title: "Mục đích sử dụng",
        paragraphs: [
          "FoxClass dùng thông tin để xác thực và hỗ trợ khôi phục tài khoản, phân quyền lớp, quản lý hồ sơ sinh viên, theo dõi thu chi, đối chiếu giao dịch và tạo báo cáo Excel.",
          "Thông tin liên hệ được dùng để gửi email liên quan đến tài khoản và phản hồi yêu cầu hỗ trợ hoặc yêu cầu về dữ liệu cá nhân.",
        ],
      },
      {
        id: "truy-cap-va-chia-se",
        title: "Quyền truy cập và chia sẻ",
        paragraphs: [
          "Ban cán sự có thể xem dữ liệu của các lớp mình tạo hoặc được thêm vào. Quản trị viên có thể truy cập dữ liệu lớp để quản lý dịch vụ. Cấp quyền vào lớp có thể cho phép người được thêm xem hồ sơ, dữ liệu quỹ và xuất báo cáo.",
          "Ứng dụng dùng MongoDB để lưu dữ liệu. Nhà cung cấp hạ tầng và dịch vụ gửi email hỗ trợ vận hành, xác minh tài khoản và khôi phục mật khẩu. Dữ liệu cũng có thể được cung cấp khi pháp luật yêu cầu.",
          "Tệp Excel đã tải xuống có thể được lưu và chuyển tiếp bên ngoài FoxClass. Người có quyền xuất tệp cần giới hạn dữ liệu và người nhận theo mục đích sử dụng.",
        ],
      },
      {
        id: "luu-tru-va-xoa",
        title: "Lưu trữ, cập nhật và xóa",
        paragraphs: [
          "Dữ liệu tài khoản, lớp và sinh viên được lưu để cung cấp dịch vụ và quản lý lớp. Dữ liệu giao dịch có thể tiếp tục được lưu để tra cứu, đối chiếu sổ quỹ hoặc đáp ứng yêu cầu pháp luật áp dụng.",
          "Khi xóa sinh viên khỏi một đợt, hồ sơ sinh viên vẫn còn trong lớp và khoản đã thu vẫn nằm trong sổ quỹ. Xóa hồ sơ sinh viên khỏi lớp là thao tác riêng, có tùy chọn xử lý bản ghi đóng quỹ và giao dịch liên quan.",
          "Một số thay đổi giao dịch được lưu trong lịch sử. Thao tác xóa trên FoxClass không thu hồi được tệp đã tải xuống hoặc bản sao đã chia sẻ.",
        ],
      },
      {
        id: "du-lieu-tre-em",
        title: "Dữ liệu của học sinh và sinh viên",
        paragraphs: [
          "Hồ sơ lớp có thể bao gồm dữ liệu của người chưa thành niên. Người nhập hồ sơ cần xác định thẩm quyền, chỉ nhập thông tin cần thiết và thực hiện việc thông báo hoặc xin phép theo quy định áp dụng.",
          "Học sinh, sinh viên, phụ huynh hoặc người đại diện theo pháp luật có thể liên hệ người vận hành để hỏi về dữ liệu hoặc gửi yêu cầu xử lý.",
        ],
      },
      {
        id: "bao-ve-du-lieu",
        title: "Bảo vệ tài khoản và dữ liệu",
        paragraphs: [
          "FoxClass dùng mã băm để bảo vệ mật khẩu và kiểm tra quyền khi truy cập dữ liệu lớp. Mã hoặc liên kết xác minh và khôi phục có thời hạn. Khi đổi email hoặc đổi hay đặt lại mật khẩu, các phiên đăng nhập trước đó bị vô hiệu hóa.",
          "Đăng xuất khi dùng thiết bị chung và kiểm tra người nhận trước khi gửi báo cáo. Nếu có dấu hiệu lộ dữ liệu hoặc truy cập trái phép, hãy báo người vận hành qua địa chỉ liên hệ bên dưới.",
        ],
      },
      {
        id: "quyen-va-yeu-cau",
        title: "Quyền và yêu cầu về dữ liệu",
        paragraphs: [
          "Theo quy định áp dụng, bạn có thể yêu cầu được biết về việc xử lý dữ liệu, xem hoặc sửa thông tin, yêu cầu cung cấp, xóa hoặc hạn chế xử lý, phản đối việc xử lý hoặc rút lại sự đồng ý khi phù hợp.",
          "Khi gửi yêu cầu qua email, hãy mô tả thông tin liên quan và việc bạn muốn thực hiện. Người vận hành có thể cần xác minh danh tính hoặc quyền đại diện trước khi xử lý. Không gửi mật khẩu, mã xác minh hoặc toàn bộ danh sách lớp để chứng minh yêu cầu.",
          "Phiên bản chính sách mới nhất được đăng tại trang này.",
        ],
        source: {
          label: "Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15",
          url: "https://vanban.chinhphu.vn/?docid=214590&pageid=27160",
        },
      },
    ],
  },
};

import type { Metadata } from 'next';
import { contact } from '@/components/contact';
import { getLang, getT } from '@/lib/lang-server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT())('Privacy', 'Quyền riêng tư')} - TalkBuddyNTU` };
}

/** Two whole texts, so that each reads as one piece. A change to one is a change to both. */
export default async function Privacy() {
  return (await getLang()) === 'vi' ? <Vietnamese /> : <English />;
}

const English = () => (
  <div className="max-w-prose">
    <h1>Privacy</h1>
    <p>TalkBuddyNTU is a site where students of Nha Trang University practise speaking with tutors. Last updated 30 December 2026.</p>

    <h2>What we store</h2>
    <ul>
      <li>From your NTU Google account: your name, email address and profile picture link. We never see your password.</li>
      <li>A personal Google address, if you link one to keep your account after graduation. We use it to sign you in and to send notices.</li>
      <li>If you apply to be a tutor: your major, year, languages, certificate and your reasons, and a certificate photo if you add one. Only you and admins see them. The photo is deleted once your application is decided.</li>
      <li>Your classes: what you host or sign up for, when you join and leave, and whether you raised your hand. During your turn to speak, also whether you asked for help or passed: only the tutor sees it, and we keep only the latest one of the class.</li>
      <li>How many seconds you spoke in each class, worked out from the video service&apos;s signal that someone is speaking, never the sound itself. Only you see the number, on My progress. When no speech was detected, the tutor sees that next to your name in the list for giving points.</li>
      <li>When you last finished practising from a class&apos;s notes, so the reminder on the Classes page goes away.</li>
      <li>Which words and mistakes from your classes&apos; notes you said you know, and the day each comes back in your word reef. We keep a code for each line, not its text.</li>
      <li>Class requests you make or join. Other people see how many are waiting, not who. Admins can see who asked, joined or left. When a tutor hosts the class, the tutor sees who is booked.</li>
      <li>What you write or send: class chat, notes (your own notes can start once you have booked a class, and only you see them on the site), ratings, reports, appeals and files you attach as evidence.</li>
      <li>A photo of your own, if you upload one as your avatar. We keep only a small square copy, until you delete it on your profile page.</li>
      <li>When you want the class reminder email, or that you turned it off. The theme, motion and sound choices in Settings, and your music genre and volume, stay in your browser.</li>
      <li>Your points, shop items, warnings and flags, and a log of actions taken on the site.</li>
      <li>Gió&apos;s weekly letters to you, and whether you let an AI help write them. Only you see your letters on the site.</li>
      <li>If you share a win: a link to a page for it, and whether it shows your name and avatar, until you delete it in Settings.</li>
      <li>The last day you opened the site while signed in, and how many days in a row, for the 30-day gift.</li>
      <li>Your daily challenge ticks and the day of the last one. A speaking challenge is recorded on your device only and is never sent to us.</li>
    </ul>
    <p>Video and audio are sent live and are not recorded. We use cookies only to keep you signed in and to remember your language. We show no ads and sell no data.</p>

    <h2>Who can see it</h2>
    <ul>
      <li>People in your class see your name, video and chat. After the class, those who took part can read the chat, the tutor&apos;s notes and who attended.</li>
      <li>If you use your own photo as your avatar, it shows next to your name, and signed-in people can see it.</li>
      <li>
        Anyone with the link can see a win you share. Your name and avatar (your own photo, if you use one) are on it only if you switch them on.
        You can hide them or delete the link in Settings, but Facebook, X and other apps may keep a copy, and so may anyone who saved the picture.
      </li>
      <li>A tutor sees the ratings for their class without the names of who gave them.</li>
      <li>The people who run the site can see accounts, activity, ratings, reports and evidence, to run it and to deal with complaints.</li>
    </ul>

    <h2>AI</h2>
    <p>
      Only if you say yes, an AI (DeepSeek V4.1 Flash) helps write Gió&apos;s weekly letter to you. We send it the topics, languages and levels of
      your classes, how many you came to, your minutes and turns to speak, your next class, and the words and mistakes your tutors wrote down. We do not send your
      name, email, private notes or class chat. Tutors are asked to leave names out of their notes, but one could still be in them. You can turn
      this off in Settings at any time. The facts go through Vercel, which does not keep
      them, to one of three companies in the United States that run this AI: Baseten, Together AI or Fireworks AI. They do not go to DeepSeek, the company in
      China that made it, and we allow no use of them to train AI.
    </p>

    <h2>Services that handle it for us</h2>
    <p>
      Google (sign-in), Supabase (database and files, in Singapore), Vercel (website, in Singapore), LiveKit (video), Resend (emails) and, if you
      allow it, Baseten, Together AI or Fireworks AI (Gió&apos;s letters).
      These services may keep technical records such as your IP address.
    </p>

    <h2>How long we keep it</h2>
    <p>
      The activity log and sent emails are deleted after one year, and evidence one year after its report. Other information is kept while the
      site is running, unless you ask us to delete it.
    </p>

    <h2>Your choices</h2>
    <p>
      You can ask for a copy of your information, a correction or deletion. Some records, such as points history, may have to be kept. Write to{' '}
      <a href={`mailto:${contact}`}>{contact}</a>.
    </p>
  </div>
);

const Vietnamese = () => (
  <div className="max-w-prose">
    <h1>Quyền riêng tư</h1>
    <p>TalkBuddyNTU là trang để sinh viên Trường Đại học Nha Trang luyện nói cùng trợ giảng. Cập nhật lần cuối ngày 30/12/2026.</p>

    <h2>Chúng tôi lưu những gì</h2>
    <ul>
      <li>Từ tài khoản Google NTU của bạn: tên, địa chỉ email và liên kết ảnh đại diện. Chúng tôi không bao giờ thấy mật khẩu của bạn.</li>
      <li>Một địa chỉ Google cá nhân, nếu bạn liên kết để giữ tài khoản sau khi tốt nghiệp. Chúng tôi dùng địa chỉ này để đăng nhập cho bạn và gửi thông báo.</li>
      <li>Nếu bạn đăng ký làm trợ giảng: ngành, năm học, ngôn ngữ, chứng chỉ và lý do của bạn, cùng ảnh chứng chỉ nếu bạn thêm. Chỉ bạn và quản trị viên xem được. Ảnh bị xóa khi đơn của bạn có quyết định.</li>
      <li>Các lớp của bạn: lớp bạn mở hoặc đăng ký, lúc bạn vào và rời lớp, và bạn có giơ tay hay không. Trong lượt nói của bạn, cả việc bạn xin giúp đỡ hay nhường lượt: chỉ trợ giảng thấy, và chúng tôi chỉ giữ lần gần nhất của lớp.</li>
      <li>Số giây bạn đã nói trong mỗi lớp, tính từ tín hiệu của dịch vụ video cho biết ai đang nói, không bao giờ từ chính âm thanh. Chỉ bạn thấy con số này, ở trang Tiến bộ của tôi. Khi không nhận thấy tiếng nói, trợ giảng thấy điều đó cạnh tên bạn trong danh sách cho điểm.</li>
      <li>Lần gần nhất bạn luyện xong ghi chú của một lớp, để lời nhắc trên trang Lớp học biến mất.</li>
      <li>Những từ và lỗi trong ghi chú lớp học mà bạn bấm là đã thuộc, và ngày mỗi mục quay lại trong rạn từ vựng. Chúng tôi giữ một mã cho mỗi dòng, không giữ nội dung của dòng.</li>
      <li>Yêu cầu mở lớp bạn tạo hoặc tham gia. Người khác thấy có bao nhiêu người đang chờ, không thấy là ai. Quản trị viên xem được ai đã yêu cầu, tham gia hoặc rời đi. Khi một trợ giảng nhận mở lớp, trợ giảng đó thấy ai đã có chỗ.</li>
      <li>Những gì bạn viết hoặc gửi: tin nhắn trong lớp, ghi chú (bạn có thể ghi chú riêng từ khi đặt chỗ, và chỉ bạn thấy trên trang), đánh giá, báo cáo, khiếu nại và tệp bạn đính kèm làm bằng chứng.</li>
      <li>Ảnh của riêng bạn, nếu bạn tải lên làm ảnh đại diện. Chúng tôi chỉ giữ một bản nhỏ hình vuông, cho đến khi bạn xóa ở trang hồ sơ.</li>
      <li>Lúc bạn muốn nhận email nhắc lịch học, hoặc việc bạn đã tắt nó. Lựa chọn giao diện, chuyển động và âm báo trong Cài đặt, cùng thể loại nhạc và âm lượng, nằm trong trình duyệt của bạn.</li>
      <li>Điểm, vật phẩm, cảnh cáo và cờ của bạn, và nhật ký các thao tác trên trang.</li>
      <li>Thư hằng tuần Gió gửi bạn, và việc bạn có cho AI giúp viết thư hay không. Chỉ bạn thấy thư của mình trên trang.</li>
      <li>Nếu bạn chia sẻ một phần thưởng: liên kết đến trang của phần thưởng đó, và trang có hiện tên cùng ảnh đại diện của bạn hay không, cho đến khi bạn xóa trong Cài đặt.</li>
      <li>Ngày gần nhất bạn mở trang khi đã đăng nhập, và số ngày liên tiếp, cho quà 30 ngày.</li>
      <li>Số dấu thử thách hằng ngày của bạn và ngày nhận dấu gần nhất. Bài nói trong thử thách chỉ được ghi trên thiết bị của bạn và không bao giờ gửi cho chúng tôi.</li>
    </ul>
    <p>Hình và tiếng được truyền trực tiếp và không được ghi lại. Chúng tôi chỉ dùng cookie để giữ bạn đăng nhập và nhớ ngôn ngữ bạn chọn. Chúng tôi không hiện quảng cáo và không bán dữ liệu.</p>

    <h2>Ai xem được</h2>
    <ul>
      <li>Người trong lớp thấy tên, hình và tin nhắn của bạn. Sau buổi học, những người đã tham gia đọc được tin nhắn, ghi chú của trợ giảng và danh sách người có mặt.</li>
      <li>Nếu bạn dùng ảnh của riêng mình làm ảnh đại diện, ảnh hiện cạnh tên bạn, và người đã đăng nhập xem được.</li>
      <li>
        Ai có liên kết đều xem được phần thưởng bạn chia sẻ. Tên và ảnh đại diện của bạn (ảnh của riêng bạn, nếu bạn dùng) chỉ hiện khi bạn bật.
        Bạn có thể ẩn chúng hoặc xóa liên kết trong Cài đặt, nhưng Facebook, X và ứng dụng khác có thể giữ một bản sao, và người đã lưu ảnh cũng vậy.
      </li>
      <li>Trợ giảng xem được đánh giá về lớp của mình, không kèm tên người đánh giá.</li>
      <li>Những người vận hành trang xem được tài khoản, hoạt động, đánh giá, báo cáo và bằng chứng, để vận hành trang và xử lý khiếu nại.</li>
    </ul>

    <h2>AI</h2>
    <p>
      Chỉ khi bạn đồng ý, một AI (DeepSeek V4.1 Flash) giúp viết thư hằng tuần của Gió cho bạn. Chúng tôi gửi cho AI chủ đề, ngôn ngữ và trình độ
      các lớp của bạn, số buổi bạn đã học, số phút và số lượt nói, lớp sắp tới của bạn, cùng những từ và lỗi trợ giảng đã ghi lại. Chúng tôi không gửi
      tên, email, ghi chú riêng hay tin nhắn trong lớp của bạn. Trợ giảng được nhắc không ghi tên ai trong ghi chú, nhưng vẫn có thể còn sót. Bạn có thể
      tắt trong Cài đặt bất cứ lúc nào. Thông tin đi qua Vercel, nơi không giữ lại, đến một trong ba công ty ở Hoa Kỳ chạy AI này: Baseten, Together AI
      hoặc Fireworks AI. Thông tin không đến DeepSeek, công ty Trung Quốc tạo ra AI này, và chúng tôi không cho phép dùng thông tin để huấn luyện AI.
    </p>

    <h2>Các dịch vụ xử lý dữ liệu giúp chúng tôi</h2>
    <p>
      Google (đăng nhập), Supabase (cơ sở dữ liệu và tệp, đặt tại Singapore), Vercel (trang web, đặt tại Singapore), LiveKit (video), Resend (email) và,
      nếu bạn cho phép, Baseten, Together AI hoặc Fireworks AI (thư của Gió).
      Các dịch vụ này có thể giữ dữ liệu kỹ thuật như địa chỉ IP của bạn.
    </p>

    <h2>Chúng tôi giữ trong bao lâu</h2>
    <p>
      Nhật ký hoạt động và email đã gửi bị xóa sau một năm, và bằng chứng bị xóa một năm sau báo cáo của nó. Thông tin khác được giữ khi trang còn
      hoạt động, trừ khi bạn yêu cầu chúng tôi xóa.
    </p>

    <h2>Lựa chọn của bạn</h2>
    <p>
      Bạn có thể yêu cầu một bản sao thông tin của mình, yêu cầu sửa hoặc xóa. Một số dữ liệu, như lịch sử điểm, có thể phải được giữ lại. Hãy viết cho{' '}
      <a href={`mailto:${contact}`}>{contact}</a>.
    </p>
  </div>
);

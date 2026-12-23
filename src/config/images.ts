// ===== Ảnh dùng trong app — đổi đường dẫn file ở đây =====
// Để file ảnh trong src/assets/ rồi sửa đường dẫn ở dòng import. Khi build, Vite tự nhúng ảnh
// (kể cả bản Streamlit 1 file HTML). Đặt giá trị = null để dùng bản vẽ sẵn bằng code.
import rulesBanner from '@/assets/5s-champion-banner.jpg'

export const IMAGES = {
  /** Logo xipat. null = logo chữ vẽ bằng code (src/components/XipatLogo.tsx) */
  logo: null as string | null,
  /** Banner đầu màn Thể lệ 5S. null = banner vẽ bằng code, ngày và giải thưởng lấy từ CAMPAIGN (src/lib/score.ts) */
  rulesBanner: rulesBanner as string | null,
}

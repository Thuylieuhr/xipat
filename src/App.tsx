import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '@/components/layout/AppLayout'
import Placeholder from '@/pages/Placeholder'
import Overview from '@/pages/5s/Overview'
import MyViolations from '@/pages/5s/MyViolations'
import ReportViolation from '@/pages/5s/ReportViolation'
import ReviewReports from '@/pages/5s/ReviewReports'
import TeamScore from '@/pages/5s/TeamScore'
import Statistics from '@/pages/5s/Statistics'
import Rules from '@/pages/5s/Rules'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/5s/overview" replace />} />
        <Route path="/5s" element={<Navigate to="/5s/overview" replace />} />
        <Route path="/5s/overview" element={<Overview />} />
        <Route path="/5s/my-violations" element={<MyViolations />} />
        <Route path="/5s/report" element={<ReportViolation />} />
        <Route path="/5s/score" element={<TeamScore />} />
        <Route path="/5s/review" element={<ReviewReports />} />
        <Route path="/5s/stats" element={<Statistics />} />
        <Route path="/5s/rules" element={<Rules />} />
        {/* Thêm route cho tính năng mới ở đây */}
        <Route path="*" element={<Placeholder />} />
      </Route>
    </Routes>
  )
}

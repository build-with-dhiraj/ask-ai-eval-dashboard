import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Pulse } from '@/pages/Pulse'
import { Engineering } from '@/pages/Engineering'
import { Quality } from '@/pages/Quality'
import { Behavioural } from '@/pages/Behavioural'
import { ProductionEval } from '@/pages/ProductionEval'
import { Trace } from '@/pages/Trace'
import { Experiments } from '@/pages/Experiments'
import { StudentVoice } from '@/pages/StudentVoice'
import { ContextHealth } from '@/pages/ContextHealth'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Pulse />} />
          <Route path="/engineering" element={<Engineering />} />
          <Route path="/quality" element={<Quality />} />
          <Route path="/behavioural" element={<Behavioural />} />
          <Route path="/production-eval" element={<ProductionEval />} />
          <Route path="/experiments" element={<Experiments />} />
          <Route path="/student-voice" element={<StudentVoice />} />
          <Route path="/context-health" element={<ContextHealth />} />
          <Route path="/trace" element={<Trace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { TabBar } from './components/TabBar'
import Today from './screens/Today'
import Library from './screens/Library'
import ExerciseDetail from './screens/ExerciseDetail'
import ExerciseEdit from './screens/ExerciseEdit'
import Plans from './screens/Plans'
import PlanDetail from './screens/PlanDetail'
import Player from './screens/Player'
import Diary from './screens/Diary'
import More from './screens/More'
import ProfileScreen from './screens/ProfileScreen'
import Acute from './screens/Acute'
import Knowledge, { Article } from './screens/Knowledge'
import Trend from './screens/Trend'
import Report from './screens/Report'
import Achievements from './screens/Achievements'
import Assistant from './screens/Assistant'
import DataScreen from './screens/DataScreen'
import Appointment from './screens/Appointment'

function Shell() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const hideTabs = pathname.startsWith('/training') || pathname === '/mehr/akut'
  return (
    <>
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/uebungen" element={<Library />} />
        <Route path="/uebungen/neu" element={<ExerciseEdit />} />
        <Route path="/uebungen/:id" element={<ExerciseDetail />} />
        <Route path="/uebungen/:id/bearbeiten" element={<ExerciseEdit />} />
        <Route path="/plan" element={<Plans />} />
        <Route path="/plan/:id" element={<PlanDetail />} />
        <Route path="/training/:planId" element={<Player />} />
        <Route path="/tagebuch" element={<Diary />} />
        <Route path="/tagebuch/verlauf" element={<Trend />} />
        <Route path="/tagebuch/termin" element={<Appointment />} />
        <Route path="/tagebuch/:date" element={<Diary />} />
        <Route path="/mehr" element={<More />} />
        <Route path="/mehr/profil" element={<ProfileScreen />} />
        <Route path="/mehr/akut" element={<Acute />} />
        <Route path="/mehr/wissen" element={<Knowledge />} />
        <Route path="/mehr/wissen/:slug" element={<Article />} />
        <Route path="/mehr/bericht" element={<Report />} />
        <Route path="/mehr/erfolge" element={<Achievements />} />
        <Route path="/mehr/assistent" element={<Assistant />} />
        <Route path="/mehr/daten" element={<DataScreen />} />
        <Route path="*" element={<Today />} />
      </Routes>
      {!hideTabs && <TabBar />}
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}

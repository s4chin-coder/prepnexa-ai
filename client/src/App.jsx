import React, { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Auth from './pages/Auth'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { setUserData } from './redux/userSlice'
import InterviewPage from './pages/InterviewPage'
import InterviewHistory from './pages/InterviewHistory'
import Pricing from './pages/Pricing'
import InterviewReport from './pages/InterviewReport'
import ErrorBoundary from './components/ErrorBoundary'
import { initClientSentry } from './utils/sentry'
import { ServerUrl, clearAuthToken, getAuthToken } from './utils/serverUrl'

export { ServerUrl }
axios.defaults.timeout = 60000
axios.defaults.headers.common["X-Requested-With"] = "XMLHttpRequest"

axios.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = String(error?.config?.url || "");
    if (error?.response?.status === 401 && !reqUrl.includes("/api/auth/google")) {
      clearAuthToken();
    }
    return Promise.reject(error);
  }
);

initClientSentry()

function App() {
  const [serverWaking, setServerWaking] = useState(false)
  const dispatch = useDispatch()
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme");
    if (storedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else if (storedTheme === "light") {
      document.documentElement.classList.remove("dark");
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      document.documentElement.classList.add("dark");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const wakeTimer = setTimeout(() => {
      if (active) setServerWaking(true);
    }, 3000);

    const checkHealth = async () => {
      try {
        if (ServerUrl) {
          await axios.get(`${ServerUrl}/health`, { timeout: 30000 });
        }
      } catch {
        // Health probe failure is handled gracefully
      } finally {
        clearTimeout(wakeTimer);
        if (active) setServerWaking(false);
      }
    };

    checkHealth();
    return () => {
      active = false;
      clearTimeout(wakeTimer);
    };
  }, []);

  useEffect(()=>{
    const getUser = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/user/current-user", {withCredentials:true})
        dispatch(setUserData(result.data))
      } catch (error) {
        console.log(error)
        dispatch(setUserData(null))
      }
    }
    getUser()

  },[dispatch])
  return (
    <ErrorBoundary>
      {serverWaking && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200"
        >
          Waking up the server... Render free-tier cold starts can take a few seconds.
        </div>
      )}
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/auth' element={<Auth/>}/>
        <Route path='/interview' element={<InterviewPage/>}/>
        <Route path='/history' element={<InterviewHistory/>}/>
        <Route path='/pricing' element={<Pricing/>}/>
        <Route path='/report/:id' element={<InterviewReport/>}/>
      </Routes>
    </ErrorBoundary>
  )
}

export default App

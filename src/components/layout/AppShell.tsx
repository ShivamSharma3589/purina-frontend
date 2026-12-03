import { Outlet } from "react-router-dom";
import Header from "./Header";
import SummaryBar from "./SummaryBar";
import SignalTicker from "./SignalTicker";
import Sidebar from "./Sidebar";
// import ChatFab from '../chat/ChatFab';
// import ChatPanel from '../chat/ChatPanel';
import RequireAuth from "../auth/RequireAuth";

export default function AppShell() {
  return (
    <RequireAuth>
      <div id="app-shell">
        <Header />
        <div id="body-row">
          <Sidebar />
          <div id="content-col">
            <SummaryBar />
            <SignalTicker />
            <main id="main-area">
              <Outlet />
            </main>
          </div>
        </div>
        {/* <ChatFab /> */}
        {/* <ChatPanel /> */}
      </div>
    </RequireAuth>
  );
}

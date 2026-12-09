import React, { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import RequireRole from "./components/auth/RequireRole";
import RouteLoader from "./components/common/RouteLoader";

const OverviewView = lazy(() => import("./views/OverviewView"));
const IntentOverviewView = lazy(() => import("./views/IntentOverviewView"));
const GlobalView = lazy(() => import("./views/GlobalView"));
const CompareView = lazy(() => import("./views/CompareView"));
const CategoriesView = lazy(() => import("./views/CategoriesView"));
const KeywordsView = lazy(() => import("./views/KeywordsView"));
const ChatView = lazy(() => import("./views/ChatView"));
const ArchitectureView = lazy(() => import("./views/ArchitectureView"));
const AdminPanel = lazy(() => import("./components/admin/AdminPanel"));

const withSuspense = (Component: React.ComponentType) => (
  <Suspense fallback={<RouteLoader />}>
    <RouteLoader />
  </Suspense>
);

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/overview" replace /> },
      { path: "overview", element: withSuspense(OverviewView) },
      { path: "intent-overview", element: withSuspense(IntentOverviewView) },
      { path: "global", element: withSuspense(GlobalView) },
      { path: "compare", element: withSuspense(CompareView) },
      { path: "categories", element: withSuspense(CategoriesView) },
      { path: "keywords", element: withSuspense(KeywordsView) },
      { path: "chat", element: withSuspense(ChatView) },
      { path: "architecture", element: withSuspense(ArchitectureView) },
      {
        path: "admin",
        element: (
          <RequireRole roles={["owner", "admin"]}>
            {withSuspense(AdminPanel)}
          </RequireRole>
        ),
      },
    ],
  },
]);

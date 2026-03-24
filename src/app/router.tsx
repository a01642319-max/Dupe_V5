import { createBrowserRouter, Navigate, Outlet } from "react-router-dom"
import RootLayout from "@/components/layout/RootLayout"
import AuthLayout from "@/components/layout/AuthLayout"
import ProtectedRoute from "@/components/layout/ProtectedRoute"
import LoginPage from "@/features/auth/pages/LoginPage"
import RegisterPage from "@/features/auth/pages/RegisterPage"
import OnboardingPage from "@/features/onboarding/pages/OnboardingPage"

import DashboardPage from "@/features/dashboard/pages/DashboardPage"
import ContactsPage from "@/features/contacts/pages/ContactsPage"
import UsersPage from "@/features/users/pages/UsersPage"
import PropertiesPage from "@/features/properties/pages/PropertiesPage"
import PropertyFormPage from "@/features/properties/pages/PropertyFormPage"
import PropertyDetailPage from "@/features/properties/pages/PropertyDetailPage"
import RealEstateLeadsPage from "@/features/leads/pages/RealEstateLeadsPage"
import MortgageLeadsPage from "@/features/leads/pages/MortgageLeadsPage"
import WebsiteConfigPage from "@/features/website/pages/WebsiteConfigPage"
import SitePreviewPage from "@/features/website/pages/SitePreviewPage"
import MarketPage from "@/features/market/pages/MarketPage"
import IntegrationsPage from "@/features/integrations/pages/IntegrationsPage"
import BillingPage from "@/features/billing/pages/BillingPage"
import PlansPage from "@/features/billing/pages/PlansPage"
import BillingSuccessPage from "@/features/billing/pages/BillingSuccessPage"
import BillingCancelPage from "@/features/billing/pages/BillingCancelPage"
import SettingsPage from "@/features/settings/pages/SettingsPage"
import InvitationsPage from "@/features/invitations/pages/InvitationsPage"

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ]
  },
  {
    path: "/site-preview/:subdomain",
    element: <SitePreviewPage />
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <Outlet />
      </ProtectedRoute>
    ),
    children: [
      {
        path: "onboarding",
        element: <OnboardingPage />
      },
      {
        path: "",
        element: <RootLayout />,
        children: [
          {
            index: true,
            element: <DashboardPage />,
          },
      {
        path: "contacts",
        element: <ContactsPage />,
      },
      {
        path: "users",
        element: <UsersPage />,
      },
      {
        path: "properties",
        children: [
          { index: true, element: <PropertiesPage /> },
          { path: "new", element: <PropertyFormPage /> },
          { path: ":id", element: <PropertyDetailPage /> },
          { path: ":id/edit", element: <PropertyFormPage /> },
        ]
      },
      {
        path: "leads",
        children: [
          { path: "mortgage", element: <MortgageLeadsPage /> },
          { path: "real-estate", element: <RealEstateLeadsPage /> },
          { index: true, element: <Navigate to="real-estate" replace /> },
        ]
      },
      {
        path: "web",
        element: <WebsiteConfigPage />,
      },
      {
        path: "market",
        element: <MarketPage />,
      },
      {
        path: "integrations",
        element: <IntegrationsPage />,
      },
      {
        path: "billing",
        children: [
          { index: true, element: <BillingPage /> },
          { path: "success", element: <BillingSuccessPage /> },
          { path: "cancel", element: <BillingCancelPage /> },
        ]
      },
      {
        path: "plans",
        element: <PlansPage />,
      },
      {
        path: "settings",
        element: <SettingsPage />,
      },
      {
        path: "invitations",
        element: <InvitationsPage />,
      },
      // Other routes will be added here
        ]
      }
    ]
  },
  {
    path: "*",
    element: <Navigate to="/" replace />
  }
])


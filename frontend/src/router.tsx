import { createBrowserRouter } from "react-router";
import RootLayout from "./layouts/RootLayout";
import ServicesPage from "@/features/services/routes/ServicesPage";
import BookingPage from "./features/bookings/routes/BookingPage";
import ServicePage from "./features/services/routes/ServicePage";
import CustomerBookingHistoryPage from "./features/bookings/routes/CustomerBookingHistoryPage";
import StatisticsPage from "./features/statistics/routes/StatisticsPage";
import UsersPage from "./features/users/routes/UsersPage";
import ResetPasswordPage from "./features/auth/routes/ResetPasswordPage";
import VerifyEmailPage from "./features/auth/routes/VerifyEmailPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <ServicesPage />,
      },
      {
        path: "booking/:serviceId",
        element: <BookingPage />,
      },
      {
        path: "services/:serviceId",
        element: <ServicePage />,
      },
      {
        path: "my-bookings",
        element: <CustomerBookingHistoryPage />,
      },
      {
        path: "statistics",
        element: <StatisticsPage />,
      },
      {
        path: "users",
        element: <UsersPage />,
      },
      {
        path: "reset-password",
        element: <ResetPasswordPage />,
      },
      {
        path: "verify-email",
        element: <VerifyEmailPage />,
      },
    ],
  },
]);

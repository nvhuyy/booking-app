import { createBrowserRouter } from "react-router";
import RootLayout from "./layouts/RootLayout";
import ServicesPage from "@/features/services/routes/ServicesPage";
import BookingPage from "./features/bookings/routes/BookingPage";
import ServicePage from "./features/services/routes/ServicePage";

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
    ],
  },
]);

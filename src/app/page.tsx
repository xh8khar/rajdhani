import Dashboard from "@/components/Dashboard";
import { HOTEL_NAME } from "@/lib/config";

export default function Home() {
  return <Dashboard hotelName={HOTEL_NAME} />;
}

import QueryProvider from "@/Stores/provider/QueryProvider";
export default function Main({ children }: { children: React.ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}

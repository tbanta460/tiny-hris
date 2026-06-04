import { ReactQueryProvider } from "@/provider/queryProvider";
export default function Main({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ReactQueryProvider>
        <div>
            {children}
        </div>
    </ReactQueryProvider>
  );
}

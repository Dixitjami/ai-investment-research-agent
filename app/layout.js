import "./globals.css";

export const metadata = {
  title: "AI Investment Research Agent",
  description: "Research public companies with financial data, news sentiment, and an AI investment analyst agent."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

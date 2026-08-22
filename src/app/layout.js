import "./styles.css";

export const metadata = {
  title: "VAX",
  description: "Una simulazione epidemiologica S–V–I–R con React e p5.js",
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}

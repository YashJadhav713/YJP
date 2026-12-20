export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div>
            <strong style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}>Yash Jadhav</strong> · Full-Stack
            Developer &amp; Realistic Sketch Artist
          </div>
          <div>
            © {new Date().getFullYear()} Portfolio203.netlify.app · Powered by Netlify Database &amp; Gini AI
          </div>
        </div>
      </div>
    </footer>
  );
}

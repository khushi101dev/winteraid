import './App.css'

function App() {
  return (
    <div className="app">
      <nav className="navbar">
        <h2>❄ WinterAid</h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#help">Get Help</a>
          <a href="#donate">Donate</a>
        </div>

        <button className="volunteer-btn">Join as Volunteer</button>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="tagline">❄ WINTER RELIEF, TOGETHER</span>

          <h1>No one should face winter alone.</h1>

          <p>
            Connecting people in need with warm clothing, blankets,
            safe shelters and compassionate volunteers.
          </p>

          <div className="hero-buttons">
            <button className="primary-btn">Find Assistance →</button>
            <button className="secondary-btn">Donate Resources</button>
          </div>
        </div>
      </section>

      <section className="impact" id="about">
        <h2>Together, we can make winter warmer.</h2>
        <p>Every blanket, every shelter and every helping hand matters.</p>

        <div className="stats">
          <div className="stat-card">
            <h3>120+</h3>
            <p>Blankets Available</p>
          </div>

          <div className="stat-card">
            <h3>35+</h3>
            <p>Volunteers</p>
          </div>

          <div className="stat-card">
            <h3>12+</h3>
            <p>Shelters Registered</p>
          </div>
        </div>

        <small>Illustrative demo statistics — not live operational data.</small>
      </section>

      <section className="help-section" id="help">
        <h2>How would you like to help?</h2>

        <div className="help-cards">
          <div className="help-card">
            <h3>🧣 Need Assistance?</h3>
            <p>Find winter supplies and nearby shelter information.</p>
            <button>Request Help</button>
          </div>

          <div className="help-card" id="donate">
            <h3>🎁 Donate Resources</h3>
            <p>Share blankets, jackets and other essential supplies.</p>
            <button>Donate Now</button>
          </div>

          <div className="help-card">
            <h3>🤝 Volunteer</h3>
            <p>Help coordinate and deliver winter essentials.</p>
            <button>Join Us</button>
          </div>
        </div>
      </section>

      <footer>
        <h3>❄ WinterAid</h3>
        <p>Making winter warmer, one helping hand at a time.</p>
        <p>© 2026 WinterAid. Built with care.</p>
      </footer>
    </div>
  )
}

export default App
import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

export default function App() {
  const [brain, setBrain] = useState({
    focus: 0,
    relaxation: 0,
    blink: false,
    intent: "Loading...",
    signal_quality: "Checking",
  });

  const [devices, setDevices] = useState({
    light: false,
    fan: false,
    sos: false,
  });

  const [history, setHistory] = useState([]);
  const [pendingCommand, setPendingCommand] = useState(null);
  const [systemMessage, setSystemMessage] = useState("Waiting for brain signal...");
  const [cooldown, setCooldown] = useState(false);
  const [brainMode, setBrainMode] = useState(true);

  const pendingRef = useRef(null);
  const cooldownRef = useRef(false);

  const fetchState = async () => {
    try {
      const res = await fetch(`${API_BASE}/state`);
      const data = await res.json();
      setDevices(data.devices);
      setHistory(data.history);
    } catch (err) {
      console.error("State API error:", err);
    }
  };
const triggerDemoBrain = async (pattern) => {
  try {
    await fetch(`${API_BASE}/brain/demo/${pattern}`, {
      method: "POST",
    });
    await fetchBrain();
  } catch (err) {
    console.error("Demo brain trigger error:", err);
  }
};
  const controlDevice = async (device, action) => {
    try {
      await fetch(`${API_BASE}/device/${device}/${action}`, {
        method: "POST",
      });
      await fetchState();
    } catch (err) {
      console.error("Device control error:", err);
    }
  };

  const startCooldown = () => {
    setCooldown(true);
    cooldownRef.current = true;

    setTimeout(() => {
      setCooldown(false);
      cooldownRef.current = false;
      setSystemMessage("Ready for next command.");
    }, 5000);
  };

  const confirmCommand = async () => {
    const command = pendingRef.current;

    if (!command || cooldownRef.current) return;

    setSystemMessage(`Confirmed: ${command.label}`);

    await controlDevice(command.device, command.action);

    setPendingCommand(null);
    pendingRef.current = null;

    startCooldown();
  };

  const createPendingCommand = (command) => {
    if (cooldownRef.current || pendingRef.current) return;

    setPendingCommand(command);
    pendingRef.current = command;
    setSystemMessage(`${command.label} detected. Blink to confirm.`);
  };

  const fetchBrain = async () => {
    try {
      const res = await fetch(`${API_BASE}/brain`);
      const data = await res.json();
      setBrain(data);

      if (!brainMode || cooldownRef.current) return;

      // Emergency pattern: very high focus + blink = SOS
if (data.focus > 90 && data.blink && !devices.sos) {
  setSystemMessage("Emergency brain pattern detected. SOS sent.");
  await controlDevice("sos", "trigger");
  startCooldown();
  return;
}

// Blink confirms any pending command
if (data.blink && pendingRef.current) {
  await confirmCommand();
  return;
}

      if (data.focus > 82 && !devices.light) {
        createPendingCommand({
          device: "light",
          action: "on",
          label: "Turn Light ON",
        });
      }

      if (data.relaxation > 82 && !devices.fan) {
        createPendingCommand({
          device: "fan",
          action: "on",
          label: "Turn Fan ON",
        });
      }

      if (data.focus < 45 && devices.light) {
        createPendingCommand({
          device: "light",
          action: "off",
          label: "Turn Light OFF",
        });
      }

      if (data.relaxation < 45 && devices.fan) {
        createPendingCommand({
          device: "fan",
          action: "off",
          label: "Turn Fan OFF",
        });
      }
    } catch (err) {
      console.error("Brain API error:", err);
    }
  };

  useEffect(() => {
    fetchBrain();
    fetchState();

    const interval = setInterval(() => {
      fetchBrain();
      fetchState();
    }, 1500);

    return () => clearInterval(interval);
  }, [devices.light, devices.fan]);

  const getIntentColor = () => {
    if (brain.intent.includes("Blink")) return "#fbbf24";
    if (brain.intent.includes("Focus")) return "#38bdf8";
    if (brain.intent.includes("Relaxation")) return "#22c55e";
    return "#94a3b8";
  };

  return (
    <div className="app">
      <div className="background-glow"></div>

      <header className="hero">
        <div>
          <p className="eyebrow">
            Brain-Computer Interface • Smart Environment Control
          </p>
          <h1>NeuroWorld OS</h1>
          <p className="tagline">Control the world without moving a muscle.</p>
        </div>

        <div className="top-actions">
  <div className="status-pill">
    <span className="pulse"></span>
    Backend Connected
  </div>

  <button
    className={`mode-toggle ${brainMode ? "active" : ""}`}
    onClick={() => setBrainMode(!brainMode)}
  >
    {brainMode ? "Brain Mode: ON" : "Manual Mode: ON"}
  </button>
</div>
      </header>

      <main className="layout">
        <section className="card brain-card">
          <div className="card-header">
            <div>
              <p className="section-label">Live Brain Signal</p>
              <h2>{brain.intent}</h2>
            </div>
            <div className="brain-icon">🧠</div>
          </div>

          <div className="signal-box">
            <div className="signal-row">
              <span>Focus</span>
              <strong>{brain.focus}%</strong>
            </div>
            <div className="progress">
              <div style={{ width: `${brain.focus}%` }}></div>
            </div>
          </div>

          <div className="signal-box">
            <div className="signal-row">
              <span>Relaxation</span>
              <strong>{brain.relaxation}%</strong>
            </div>
            <div className="progress green">
              <div style={{ width: `${brain.relaxation}%` }}></div>
            </div>
          </div>

          <div className="brain-stats">
            <div>
              <span>Blink</span>
              <strong>{brain.blink ? "Detected" : "No Blink"}</strong>
            </div>
            <div>
              <span>Signal</span>
              <strong>{brain.signal_quality}</strong>
            </div>
          </div>

          <div className="intent-box" style={{ borderColor: getIntentColor() }}>
            <span>Detected Intent</span>
            <strong style={{ color: getIntentColor() }}>{brain.intent}</strong>
          </div>
        </section>

        <section className="card device-card">
          <div className="card-header">
            <div>
              <p className="section-label">Environment Control</p>
              <h2>Smart Room Devices</h2>
            </div>
            <div className="brain-icon">🏠</div>
          </div>

          <div className="device-grid">
            <DeviceTile
              icon="💡"
              title="Light"
              active={devices.light}
              onClick={() =>
                controlDevice("light", devices.light ? "off" : "on")
              }
            />

            <DeviceTile
              icon="🌀"
              title="Fan"
              active={devices.fan}
              onClick={() =>
                controlDevice("fan", devices.fan ? "off" : "on")
              }
            />

            <DeviceTile
  icon="🚨"
  title="SOS Alert"
  active={devices.sos}
  danger
  onClick={() =>
    devices.sos ? controlDevice("sos", "off") : controlDevice("sos", "trigger")
  }
/>
          </div>
        </section>
        <section className="card simulator-card">
  <div className="card-header">
    <div>
      <p className="section-label">Demo Control</p>
      <h2>Brain Signal Simulator</h2>
    </div>
    <div className="brain-icon">🎛️</div>
  </div>

  <div className="simulator-grid">
    <button onClick={() => triggerDemoBrain("focus")}>
      🧠 High Focus
      <span>Creates Light ON intent</span>
    </button>

    <button onClick={() => triggerDemoBrain("relax")}>
      🌿 Deep Relaxation
      <span>Creates Fan ON intent</span>
    </button>

    <button onClick={() => triggerDemoBrain("blink")}>
      👁️ Blink Confirm
      <span>Confirms pending command</span>
    </button>

    <button className="danger-demo" onClick={() => triggerDemoBrain("emergency")}>
      🚨 Emergency Pattern
      <span>Triggers SOS alert</span>
    </button>

    <button onClick={() => triggerDemoBrain("idle")}>
      ⚪ Idle Signal
      <span>Returns system to neutral</span>
    </button>
  </div>
</section>
<section className="card room-map-card">
  <div className="card-header">
    <div>
      <p className="section-label">World Control Map</p>
      <h2>Brain-to-Room Flow</h2>
    </div>
    <div className="brain-icon">🌐</div>
  </div>

  <div className="room-map">
    <div className="map-node user-node">
      <span>🧠</span>
      <strong>User Brain</strong>
      <p>Signal detected</p>
    </div>

    <div className="map-line"></div>

    <div className="map-node hub-node">
      <span>🔷</span>
      <strong>NeuroWorld Hub</strong>
      <p>Intent + safety layer</p>
    </div>

    <div className="map-line"></div>

    <div className="world-devices">
      <div className={`mini-device ${devices.light ? "active" : ""}`}>
        <span>💡</span>
        <strong>Light</strong>
        <p>{devices.light ? "ON" : "OFF"}</p>
      </div>

      <div className={`mini-device ${devices.fan ? "active" : ""}`}>
        <span>🌀</span>
        <strong>Fan</strong>
        <p>{devices.fan ? "ON" : "OFF"}</p>
      </div>

      <div className="mini-device locked">
        <span>🚪</span>
        <strong>Door</strong>
        <p>Future</p>
      </div>

      <div className="mini-device locked">
        <span>🛏️</span>
        <strong>Bed</strong>
        <p>Future</p>
      </div>

      <div className={`mini-device sos ${devices.sos ? "active" : ""}`}>
        <span>🚨</span>
        <strong>SOS</strong>
        <p>{devices.sos ? "Sent" : "Ready"}</p>
      </div>
    </div>
  </div>
</section>
        <section className="card safety-card">
          <div className="card-header">
            <div>
              <p className="section-label">Safety Layer</p>
              <h2>Confirmation System</h2>
            </div>
            <div className="brain-icon">🛡️</div>
          </div>

          <div className={`pending-box ${pendingCommand ? "active" : ""}`}>
            <span>Pending Command</span>
            <strong>
              {pendingCommand ? pendingCommand.label : "No pending command"}
            </strong>
          </div>

          <div className="system-message">
            <span>System Status</span>
            <strong>{systemMessage}</strong>
          </div>

          <div className={`cooldown-box ${cooldown ? "cooling" : ""}`}>
            {cooldown ? "Cooldown active: preventing repeated command" : "Ready"}
          </div>
        </section>

        <section className="card history-card">
          <div className="card-header">
            <div>
              <p className="section-label">Command Log</p>
              <h2>Recent Actions</h2>
            </div>
            <div className="brain-icon">📡</div>
          </div>

          {history.length === 0 ? (
            <p className="empty">No commands yet. Try turning on the light.</p>
          ) : (
            <div className="history-list">
              {history.map((item, index) => (
                <div className="history-item" key={index}>
                  <span>{item.time}</span>
                  <strong>{item.command}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function DeviceTile({ icon, title, active, danger, onClick }) {
  return (
    <button
      className={`device-tile ${active ? "active" : ""} ${
        danger ? "danger" : ""
      }`}
      onClick={onClick}
    >
      <span className="device-icon">{icon}</span>
      <span>{title}</span>
      <strong>{active ? "ON" : "OFF"}</strong>
    </button>
  );
}
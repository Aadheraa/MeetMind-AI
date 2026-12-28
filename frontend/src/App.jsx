import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useLocation
} from "react-router-dom";
import { useParams } from "react-router-dom";

import "./App.css";

const meetings = [
  {
    title: "Project Planning Meeting",
    date: "Today, 10:30 AM",
    duration: "45 min",
    tasks: 4,
    status: "Completed"
  },
  {
    title: "UI Design Discussion",
    date: "Yesterday, 2:00 PM",
    duration: "32 min",
    tasks: 3,
    status: "Completed"
  },
  {
    title: "Development Sprint Review",
    date: "Dec 10, 11:00 AM",
    duration: "50 min",
    tasks: 6,
    status: "Completed"
  }
];

const initialTasks = [
  { id: 1, title: "Fix login authentication bug", owner: "Alex", due: "Today", done: false },
  { id: 2, title: "Update dashboard UI", owner: "Sarah", due: "Tomorrow", done: false },
  { id: 3, title: "Prepare project documentation", owner: "John", due: "Dec 15", done: true },
  { id: 4, title: "Review database schema", owner: "Alex", due: "Dec 16", done: false }
];

function Sidebar() {
  const links = [
    { to: "/", icon: "⌂", label: "Dashboard", end: true },
    { to: "/meetings", icon: "▤", label: "Meetings" },
    { to: "/upload", icon: "↑", label: "Upload Meeting" },
    { to: "/tasks", icon: "☑", label: "My Tasks" },
    { to: "/analytics", icon: "▥", label: "Analytics" }
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">M</div>
        <div>
          <h2>MeetMind<span> AI</span></h2>
          <small>Meeting intelligence</small>
        </div>
      </div>

      <p className="nav-heading">WORKSPACE</p>

      <nav>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <span className="nav-icon">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/settings" className="nav-link">
          <span className="nav-icon">⚙</span>
          Settings
        </NavLink>

        <div className="profile">
          <div className="avatar">A</div>
          <div>
            <strong>My Workspace</strong>
            <small>Personal account</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

function Header() {
  const location = useLocation();

  const titles = {
    "/": "Dashboard",
    "/meetings": "Meetings",
    "/upload": "Upload Meeting",
    "/tasks": "My Tasks",
    "/analytics": "Analytics",
    "/settings": "Settings"
  };

  return (
    <header className="topbar">
      <div>
        <p className="breadcrumb">WORKSPACE / {titles[location.pathname]}</p>
        <h2>{titles[location.pathname] || "MeetMind AI"}</h2>
      </div>

      <div className="header-right">
        <div className="notification">♧</div>
        <div className="avatar">A</div>
      </div>
    </header>
  );
}

function StatCard({ icon, label, value, note }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <h2>{value}</h2>
      <p>{note}</p>
    </div>
  );
}

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) {
    return "Good morning";
  } else if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  } else if (hour >= 17 && hour < 21) {
    return "Good evening";
  } else {
    return "Good night";
  }
};

function Dashboard() {
  const [greeting, setGreeting] = useState(getGreeting());
  const [meetings, setMeetings] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [meetingResponse, taskResponse] = await Promise.all([
        fetch("http://localhost:8000/api/meetings"),
        fetch("http://localhost:8000/api/action-items")
      ]);

      if (!meetingResponse.ok || !taskResponse.ok) {
        throw new Error("Failed to load dashboard data.");
      }

      const meetingData = await meetingResponse.json();
      const taskData = await taskResponse.json();

      setMeetings(meetingData.meetings || []);
      setTasks(taskData.action_items || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const interval = setInterval(() => {
      setGreeting(getGreeting());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Dynamic statistics
  const totalMeetings = meetings.length;
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    task => task.status === "Completed"
  ).length;

const totalDurationSeconds = meetings.reduce(
    (total, meeting) =>
        total + (Number(meeting.duration_seconds) || 0),
    0
);

const totalMinutes = Math.floor(totalDurationSeconds / 60);

const hours = Math.floor(totalMinutes / 60);
const minutes = totalMinutes % 60;

const formattedDuration =
    hours > 0
        ? `${hours} hr ${minutes} min`
        : `${minutes} min`;

  const pendingTasks = tasks.filter(
    task => task.status === "Pending"
  ).length;

  const completionRate = totalTasks > 0
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const recentMeetings = [...meetings]
    .sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    )
    .slice(0, 3);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <>
      <section className="welcome">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>{greeting}!</h1>
          <p>Turn your conversations into meaningful actions.</p>
        </div>

        <NavLink to="/upload" className="primary-btn">
          + Upload meeting
        </NavLink>
      </section>

      {error && <p className="error-message">{error}</p>}

      <section className="stats-grid">

        <StatCard
          icon="▤"
          label="Total Meetings"
          value={loading ? "..." : totalMeetings}
          note="Meetings in your workspace"
        />

        <StatCard
          icon="◷"
          label="Hours Recorded"
          title="Hours Recorded"
          value={formattedDuration}
          subtitle="Total meeting duration"
        />

        <StatCard
          icon="☑"
          label="Action Items"
          value={loading ? "..." : totalTasks}
          note="Tasks extracted"
        />

        <StatCard
          icon="✓"
          label="Completed Tasks"
          value={loading ? "..." : completedTasks}
          note={`${completionRate}% completion rate`}
        />

      </section>

      <section className="content-grid">

        <div className="panel meetings-panel">

          <div className="panel-heading">
            <div>
              <h3>Recent Meetings</h3>
              <p>Your latest meeting activity</p>
            </div>

            <NavLink to="/meetings" className="text-link">
              View all →
            </NavLink>
          </div>

          {loading ? (
            <p>Loading meetings...</p>
          ) : recentMeetings.length === 0 ? (
            <p>No meetings uploaded yet.</p>
          ) : (
            recentMeetings.map(meeting => (
              <NavLink
                to={`/meetings/${meeting.id}`}
                className="meeting-row"
                key={meeting.id}
              >
                <div className="meeting-icon">
                  {meeting.media_type === "video" ? "▶" : "▤"}
                </div>

                <div className="meeting-info">
                  <strong>{meeting.filename}</strong>
                  <small>
                    {formatDate(meeting.created_at)} ·{" "}
                    {meeting.media_type.toUpperCase()}
                  </small>
                </div>

                <span className="status">
                  {meeting.status}
                </span>
              </NavLink>
            ))
          )}

        </div>

        <div className="panel">

          <div className="panel-heading">
            <div>
              <h3>Task Overview</h3>
              <p>Current progress</p>
            </div>
          </div>

          <div
            className="progress-circle"
            style={{
              background: `conic-gradient(#8b75d7 ${completionRate}%, #e7e4ed ${completionRate}% 100%)`
            }}
          >
            <div className="circle-inner">
              <strong>{completionRate}%</strong>
              <small>Completed</small>
            </div>
          </div>

          <div className="legend">
            <span>
              <i className="dot purple"></i>
              Completed ({completedTasks})
            </span>

            <span>
              <i className="dot grey"></i>
              Pending ({pendingTasks})
            </span>
          </div>

        </div>

      </section>

      <section className="panel activity-panel">

        <div className="panel-heading">
          <div>
            <h3>Quick Actions</h3>
            <p>What would you like to do today?</p>
          </div>
        </div>

        <div className="quick-grid">

          <NavLink to="/upload" className="quick-card">
            <span>↑</span>
            <strong>Upload a meeting</strong>
            <small>Process a new recording</small>
          </NavLink>

          <NavLink to="/meetings" className="quick-card">
            <span>▤</span>
            <strong>View meetings</strong>
            <small>Explore your history</small>
          </NavLink>

          <NavLink to="/tasks" className="quick-card">
            <span>☑</span>
            <strong>Manage tasks</strong>
            <small>Track your action items</small>
          </NavLink>

        </div>
      </section>
    </>
  );
}

function Meetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [mediaFilter, setMediaFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");

  const fetchMeetings = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:8000/api/meetings"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch meetings.");
      }

      const data = await response.json();
      setMeetings(data.meetings || []);

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  const handleDelete = async (meetingId) => {
      const confirmed = window.confirm(
          "Are you sure you want to delete this meeting? Its transcript, analysis and tasks will also be deleted."
      );

      if (!confirmed) return;

      try {
          const response = await fetch(
              `http://localhost:8000/api/meetings/${meetingId}`,
              {
                  method: "DELETE"
              }
          );

          if (!response.ok) {
              throw new Error("Failed to delete meeting.");
          }

          // Remove the deleted meeting from the UI
          setMeetings(previous =>
              previous.filter(meeting => meeting.id !== meetingId)
          );

      } catch (err) {
          setError(err.message);
      }
  };

  const filteredMeetings = meetings
  .filter((meeting) =>
    meeting.filename.toLowerCase().includes(search.toLowerCase())
  )
  .filter((meeting) =>
    mediaFilter === "all"
      ? true
      : meeting.media_type === mediaFilter
  )
  .sort((a, b) => {
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();

    return sortOrder === "newest"
      ? dateB - dateA
      : dateA - dateB;
  });
  const totalMeetings = meetings.length;

  const transcribedMeetings = meetings.filter(
    (meeting) => meeting.status === "transcribed"
  ).length;

  const audioMeetings = meetings.filter(
    (meeting) => meeting.media_type === "audio"
  ).length;

  const videoMeetings = meetings.filter(
    (meeting) => meeting.media_type === "video"
  ).length;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (bytes) => {
  if (!bytes) return "0 MB";

  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
};

  return (
    <section className="panel page-panel">
      <div className="panel-heading">
        <div>
          <h3>All Meetings</h3>
          <p>Your recorded meeting history</p>
        </div>

        <div className="meeting-actions">
        <button
          className="refresh-btn"
          onClick={fetchMeetings}
          disabled={loading}>
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>

        <NavLink to="/upload" className="primary-btn">
          + New Meeting
        </NavLink>
        </div>
      </div>  

        <div className="meeting-stats">

        <div className="stat-card">
          <span>Total Meetings</span>
          <h3>{totalMeetings}</h3>
        </div>

        <div className="stat-card">
          <span>Transcribed</span>
          <h3>{transcribedMeetings}</h3>
        </div>

        <div className="stat-card">
          <span>Audio Meetings</span>
          <h3>{audioMeetings}</h3>
        </div>

        <div className="stat-card">
          <span>Video Meetings</span>
          <h3>{videoMeetings}</h3>
        </div>

      </div>

      <input
        type="text"
        placeholder="Search meetings..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="meeting-search"
      />

      <div className="meeting-controls">

        <select
          value={mediaFilter}
          onChange={(e) => setMediaFilter(e.target.value)}>
          <option value="all">All Media</option>
          <option value="audio">Audio Only</option>
          <option value="video">Video Only</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>

      </div>

      {loading && <p>Loading meetings...</p>}

      {error && <p className="error-message">{error}</p>}

      {!loading && !error && meetings.length === 0 && (
        <p>No meetings uploaded yet. Upload your first meeting!</p>
      )}

      {!loading && !error && meetings.length > 0 &&
        filteredMeetings.length === 0 && (
          <p>No matching meetings found.</p>
        )}

      
      {!loading && !error && filteredMeetings.map((meeting) => (
          <div className="meeting-item" key={meeting.id}>

              <NavLink
                  to={`/meetings/${meeting.id}`}
                  className="meeting-row"
              >
                  <div className="meeting-icon">
                      {meeting.media_type === "video" ? "▶" : "▤"}
                  </div>

                  <div className="meeting-info">
                      <strong>{meeting.filename}</strong>
                      <small>
                          {formatDate(meeting.created_at)} ·{" "}
                          {meeting.media_type.toUpperCase()} ·{" "}
                          {formatFileSize(meeting.file_size)}
                      </small>
                  </div>

                  <span className="status">
                      {meeting.status === "transcribed"
                          ? "Transcribed"
                          : "Uploaded"}
                  </span>
              </NavLink>

              <button
                  className="delete-meeting-btn"
                  onClick={() => handleDelete(meeting.id)}
              >
                  🗑 Delete
              </button>

          </div>
      ))}
    </section>
  );
}


function MeetingDetails() {
  const { meetingId } = useParams();

  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(true);
  const [analysisError, setAnalysisError] = useState("");

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        const response = await fetch(
          `http://localhost:8000/api/meetings/${encodeURIComponent(meetingId)}`
        );

        if (!response.ok) {
          throw new Error("Could not load meeting details.");
        }

        const data = await response.json();
        setMeeting(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const fetchAnalysis = async () => {
      try {
          setAnalysisLoading(true);
          setAnalysisError("");

          const response = await fetch(
              `http://localhost:8000/api/meetings/${encodeURIComponent(meetingId)}/analysis`
          );

          if (!response.ok) {
              throw new Error("Could not load meeting analysis.");
          }

          const data = await response.json();
          setAnalysis(data.analysis);

      } catch (err) {
          setAnalysisError(err.message);
      } finally {
          setAnalysisLoading(false);
      }
    };

    fetchMeeting();
    fetchAnalysis();
  }, [meetingId]);


  if (loading) {
    return <section className="panel page-panel">Loading meeting...</section>;
  }

  if (error) {
    return <section className="panel page-panel error-message">{error}</section>;
  }

  if (!meeting) {
    return <section className="panel page-panel">Meeting not found.</section>;
  }

  return (
    <section className="panel page-panel">
      <div className="panel-heading">
        <div>
          <h3>{meeting.filename}</h3>
          <p>Meeting details and transcript</p>
        </div>

        <NavLink to="/meetings" className="primary-btn">
          Back to Meetings
        </NavLink>
      </div>

      <div className="meeting-details">
        <div>
          <strong>Media Type</strong>
          <p>{meeting.media_type?.toUpperCase()}</p>
        </div>

        <div>
          <strong>Status</strong>
          <p>{meeting.status}</p>
        </div>

        <div>
          <strong>Language</strong>
          <p>{meeting.language || "Not detected yet"}</p>
        </div>

        <div>
          <strong>Uploaded On</strong>
          <p>{new Date(meeting.created_at).toLocaleString()}</p>
        </div>
      </div>

      <div className="transcript-section">
        <h3>Meeting Transcript</h3>

        {meeting.transcript ? (
          <p className="transcript-text">{meeting.transcript}</p>
        ) : (
          <p>No transcript is available for this meeting yet.</p>
        )}
      </div>
      <section className="analysis-section">
        <h2>✨ AI Meeting Insights</h2>

        {analysisLoading && <p>Loading AI insights...</p>}

        {analysisError && <p>{analysisError}</p>}

        {analysis && (
            <div className="analysis-content">

                <div className="analysis-card">
                    <h3>📝 Summary</h3>
                    <p>{analysis.summary}</p>
                </div>

                <div className="analysis-card">
                    <h3>💡 Key Points</h3>
                    <ul>
                        {analysis.key_points.map((point, index) => (
                            <li key={index}>{point}</li>
                        ))}
                    </ul>
                </div>

                <div className="analysis-card">
                    <h3>✅ Decisions</h3>
                    <ul>
                        {analysis.decisions.map((decision, index) => (
                            <li key={index}>{decision}</li>
                        ))}
                    </ul>
                </div>

                <div className="analysis-card">
                    <h3>📌 Action Items</h3>

                    {analysis.action_items.map((item, index) => (
                        <div className="action-item" key={index}>
                            <p><strong>Task:</strong> {item.task}</p>
                            <p><strong>Owner:</strong> {item.owner}</p>
                            <p><strong>Deadline:</strong> {item.deadline || "Not specified"}</p>
                        </div>
                    ))}
                </div>

            </div>
        )}
    </section>
    </section>
  );
}

function UploadMeeting() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [language, setLanguage] = useState("");

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setMessage("");
    setError("");
    setTranscript("");
    setLanguage("");

    try {
      // STEP 1: Upload audio/video
      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await fetch(
        "http://localhost:8000/api/meetings/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(
          uploadData.detail || "Upload failed."
        );
      }

      setMessage("Upload successful! Starting transcription...");

      // STEP 2: Transcribe uploaded recording
      setUploading(false);
      setProcessing(true);

      const meetingId = uploadData.meeting_id;

      const transcriptResponse = await fetch(
        `http://localhost:8000/api/meetings/transcribe/${encodeURIComponent(meetingId)}`,
        {
          method: "POST",
        }
      );

      const transcriptData = await transcriptResponse.json();

      if (!transcriptResponse.ok) {
        throw new Error(
          transcriptData.detail || "Transcription failed."
        );
      }

      // STEP 3: Display transcript
      setTranscript(transcriptData.transcript);
      setLanguage(transcriptData.language);

      setMessage("Meeting transcription completed successfully!");
      setFile(null);

    } catch (err) {
      setError(err.message || "Something went wrong.");

    } finally {
      setUploading(false);
      setProcessing(false);
    }
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    setMessage("");
    setError("");
    setTranscript("");
    setLanguage("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const allowedExtensions = [
      ".mp3", ".wav", ".m4a", ".webm",
      ".mp4", ".mov", ".mkv"
    ];

    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setFile(null);
      setError("Please select a supported audio or video file.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 100 * 1024 * 1024) {
      setFile(null);
      setError("File size must be less than 100 MB.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  return (
    <section className="panel upload-panel">

      <div className="panel-heading">
        <div>
          <h3>Upload a Meeting</h3>
          <p>Start turning your conversations into actions.</p>
        </div>
      </div>

      <label className="upload-zone">
        <input
          type="file"
          accept="audio/*,video/mp4,video/quicktime,video/x-matroska,.mp3,.wav,.m4a,.webm,.mp4,.mov,.mkv"
          onChange={handleFileChange}
          disabled={uploading || processing}
        />

        <div className="upload-icon">↑</div>

        <h3>
          {file ? file.name : "Drop your audio or video file here"}
        </h3>

        <p>Or click to browse your device</p>

        <span className="file-types">
          MP3 · WAV · M4A · WEBM · MP4 · MOV · MKV
        </span>
      </label>

      <p className="upload-note">
        Your recording will be processed to generate transcripts,
        summaries and actionable tasks.
      </p>

      {uploading && (
        <p className="upload-note">
          Uploading your meeting...
        </p>
      )}

      {processing && (
        <p className="upload-note">
          AI is transcribing your meeting. Please wait...
        </p>
      )}

      {message && (
        <p className="success-message">
          ✓ {message}
        </p>
      )}

      {error && (
        <p className="error-message">
          ✕ {error}
        </p>
      )}

      <button
        className="primary-btn"
        disabled={!file || uploading || processing}
        onClick={handleUpload}
      >
        {uploading
          ? "Uploading..."
          : processing
          ? "Transcribing..."
          : "Upload & Transcribe"}
      </button>

      {transcript && (
        <div className="transcript-section">

          <div className="panel-heading">
            <div>
              <h3>Meeting Transcript</h3>
              <p>Generated using Whisper AI</p>
            </div>
          </div>

          <p>
            <strong>Detected Language:</strong> {language}
          </p>

          <div className="transcript-content">
            {transcript}
          </div>

        </div>
      )}

    </section>
  );
}

const API_URL = "http://localhost:8000";

function MyTasks() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("All");

    async function fetchTasks() {
        try {
            setLoading(true);
            const response = await fetch(`${API_URL}/api/action-items`);

            if (!response.ok) {
                throw new Error("Failed to fetch tasks");
            }

            const data = await response.json();
            setTasks(data.action_items || []);
            setError("");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchTasks();
    }, []);

    async function updateStatus(taskId, status) {
        try {
            const response = await fetch(
                `${API_URL}/api/action-items/${taskId}/status`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status })
                }
            );

            if (!response.ok) {
                throw new Error("Could not update task status");
            }

            await fetchTasks();
        } catch (err) {
            setError(err.message);
        }
    }

    async function deleteTask(taskId) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this task?"
        );

        if (!confirmed) return;

        try {
            const response = await fetch(
                `${API_URL}/api/action-items/${taskId}`,
                { method: "DELETE" }
            );

            if (!response.ok) {
                throw new Error("Could not delete task");
            }

            setTasks(previous =>
                previous.filter(task => task.task_id !== taskId)
            );
        } catch (err) {
            setError(err.message);
        }
    }

    const filteredTasks = tasks.filter(task =>
        filter === "All" || task.status === filter
    );

    return (
        <section className="panel page-panel">
            <div className="panel-heading">
                <div>
                    <h3>Action Items</h3>
                    <p>Track tasks extracted from your meetings</p>
                </div>

                <span className="status">
                    {tasks.filter(task => task.status === "Completed").length}
                    /{tasks.length} completed
                </span>
            </div>

            <div className="task-filters">
                {["All", "Pending", "In Progress", "Completed"].map(item => (
                    <button
                        key={item}
                        onClick={() => setFilter(item)}
                        className={filter === item ? "active" : ""}
                    >
                        {item}
                    </button>
                ))}
            </div>

            {loading && <p>Loading tasks...</p>}
            {error && <p className="error-message">{error}</p>}

            {!loading && filteredTasks.length === 0 && (
                <p>No tasks found.</p>
            )}

            {!loading && filteredTasks.map(task => (
                <div className="task-row" key={task.task_id}>
                    <div className="task-details">
                        <strong>{task.task}</strong>
                        <small>
                            {task.owner || "Not specified"} · Due{" "}
                            {task.deadline || "Not specified"}
                        </small>
                    </div>

                    <select
                        value={task.status}
                        onChange={e =>
                            updateStatus(task.task_id, e.target.value)
                        }
                    >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                    </select>

                    <button
                        className="delete-task-btn"
                        onClick={() => deleteTask(task.task_id)}
                        title="Delete task"
                    >
                        🗑️
                    </button>
                </div>
            ))}
        </section>
    );
}

function Analytics() {
  const bars = [
    { day: "Mon", height: 40 },
    { day: "Tue", height: 70 },
    { day: "Wed", height: 55 },
    { day: "Thu", height: 90 },
    { day: "Fri", height: 65 },
    { day: "Sat", height: 35 },
    { day: "Sun", height: 50 }
  ];

  return (
    <>
      <section className="stats-grid">
        <StatCard icon="▤" label="Meetings" value="12" note="Total recorded" />
        <StatCard icon="◷" label="Meeting Hours" value="8.5" note="Hours recorded" />
        <StatCard icon="☑" label="Tasks Created" value="24" note="Action items" />
        <StatCard icon="✓" label="Completion" value="75%" note="Task completion rate" />
      </section>

      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Weekly Meeting Activity</h3>
            <p>Illustrative sample statistics</p>
          </div>
        </div>

        <div className="bar-chart">
          {bars.map((bar) => (
            <div className="bar-column" key={bar.day}>
              <div className="bar" style={{ height: `${bar.height}%` }}></div>
              <small>{bar.day}</small>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Settings() {
  return (
    <section className="panel page-panel">
      <h3>Workspace Settings</h3>
      <p className="muted">Manage your MeetMind AI preferences.</p>

      <div className="setting-row">
        <div>
          <strong>Workspace name</strong>
          <small>Personal workspace</small>
        </div>
        <span className="status">My Workspace</span>
      </div>

      <div className="setting-row">
        <div>
          <strong>Application version</strong>
          <small>Current development version</small>
        </div>
        <span>1.0.0</span>
      </div>
    </section>
  );
}

function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-area">
        <Header />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/upload" element={<UploadMeeting />} />
            <Route path="/tasks" element={<MyTasks />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/meetings/:meetingId" element={<MeetingDetails />}/>
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

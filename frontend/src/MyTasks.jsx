
import { useEffect, useState } from "react";
import "./MyTasks.css";

const API_URL = "http://localhost:8000";

function MyTasks() {
    const [tasks, setTasks] = useState([]);
    const [filter, setFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchTasks = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/action-items`
            );

            if (!response.ok) {
                throw new Error("Unable to fetch tasks.");
            }

            const data = await response.json();
            setTasks(data.action_items || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const updateStatus = async (taskId, status) => {
        try {
            const response = await fetch(
                `${API_URL}/api/action-items/${taskId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ status })
                }
            );

            if (!response.ok) {
                throw new Error("Could not update task status.");
            }

            setTasks(previousTasks =>
                previousTasks.map(task =>
                    task.task_id === taskId
                        ? { ...task, status }
                        : task
                )
            );

        } catch (err) {
            setError(err.message);
        }
    };

    const filteredTasks = filter === "All"
        ? tasks
        : tasks.filter(task => task.status === filter);

    const pendingCount = tasks.filter(
        task => task.status === "Pending"
    ).length;

    const progressCount = tasks.filter(
        task => task.status === "In Progress"
    ).length;

    const completedCount = tasks.filter(
        task => task.status === "Completed"
    ).length;

    if (loading) {
        return <p>Loading your tasks...</p>;
    }

    return (
        <div className="my-tasks-page">

            <div className="tasks-header">
                <div>
                    <p className="tasks-eyebrow">YOUR WORKSPACE</p>
                    <h1>My Tasks</h1>
                    <p>Stay organized and keep your meetings moving forward.</p>
                </div>

                <button onClick={fetchTasks} className="refresh-tasks">
                    ↻ Refresh
                </button>
            </div>

            <div className="task-stats">

                <div className="task-stat-card">
                    <h3>{tasks.length}</h3>
                    <p>Total Tasks</p>
                </div>

                <div className="task-stat-card">
                    <h3>{pendingCount}</h3>
                    <p>Pending</p>
                </div>

                <div className="task-stat-card">
                    <h3>{progressCount}</h3>
                    <p>In Progress</p>
                </div>

                <div className="task-stat-card">
                    <h3>{completedCount}</h3>
                    <p>Completed</p>
                </div>

            </div>

            <div className="task-list-header">
                <h2>All Action Items</h2>

                <select
                    value={filter}
                    onChange={e => setFilter(e.target.value)}
                >
                    <option value="All">All Tasks</option>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                </select>
            </div>

            {error && <p className="task-error">{error}</p>}

            <div className="task-list">

                {filteredTasks.length === 0 ? (
                    <p className="empty-tasks">
                        No tasks found.
                    </p>
                ) : (
                    filteredTasks.map(task => (
                        <div className="task-card" key={task.task_id}>

                            <div className="task-card-info">
                                <h3>{task.task}</h3>

                                <p>
                                    <strong>Owner:</strong>{" "}
                                    {task.owner || "Not specified"}
                                </p>

                                <p>
                                    <strong>Deadline:</strong>{" "}
                                    {task.deadline || "Not specified"}
                                </p>

                                <p className="task-meeting-id">
                                    Meeting: {task.meeting_id}
                                </p>
                            </div>

                            <div className="task-status">
                                <select
                                    value={task.status}
                                    onChange={e =>
                                        updateStatus(
                                            task.task_id,
                                            e.target.value
                                        )
                                    }
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>

                        </div>
                    ))
                )}

            </div>

        </div>
    );
}

export default MyTasks;

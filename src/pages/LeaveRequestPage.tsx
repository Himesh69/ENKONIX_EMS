import React, { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { format } from "date-fns";
import { db } from "../lib/firebase";
import { useAuthStore } from "../store/authStore";
import toast from "react-hot-toast";

interface MyLeave {
  id: string;
  date: string;
  leaveType: string;
  reason: string;
  status: string;
  hrComment?: string;
}

export default function LeaveRequestPage() {
  const { user, userData } = useAuthStore();
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leaves, setLeaves] = useState<MyLeave[]>([]);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, "leaveManage"),
      where("userId", "==", user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows: MyLeave[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          date: data.date || "",
          leaveType: data.leaveType || "Casual Leave",
          reason: data.reason || "",
          status: data.status || "pending",
          hrComment: data.hrComment || "",
        };
      });
      rows.sort((a, b) => b.date.localeCompare(a.date));
      setLeaves(rows);
    });
    return () => unsub();
  }, [user?.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !date || !reason.trim()) return;
    setSubmitting(true);
    try {
      const docId = `${user.uid}_${date}`;
      const ref = doc(db, "leaveManage", docId);
      const existing = await getDoc(ref);
      if (
        existing.exists() &&
        ["accepted", "rejected"].includes(existing.data().status)
      ) {
        toast.error(
          `Leave for ${date} is already ${existing.data().status} and cannot be overwritten.`
        );
        return;
      }

      await setDoc(ref, {
        userId: user.uid,
        userEmail: user.email || "",
        name: userData?.fullName || user.email || "Employee",
        department: userData?.department || "",
        date,
        leaveType,
        reason: reason.trim(),
        status: "pending",
        viewed: false,
        timestamp: serverTimestamp(),
      });
      toast.success("Leave request submitted for approval.");
      setReason("");
    } catch (err) {
      console.error("Error submitting leave request:", err);
      toast.error("Failed to submit leave request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Leave Request
      </h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 space-y-4 border border-gray-200 dark:border-gray-700"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Leave Type
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Earned Leave">Earned Leave</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Reason
          </label>
          <textarea
            required
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter reason for leave..."
            className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Leave Request"}
        </button>
      </form>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            My Leave Requests
          </h2>
        </div>
        {leaves.length === 0 ? (
          <p className="p-6 text-sm text-gray-500 dark:text-gray-400">
            No leave requests submitted yet.
          </p>
        ) : (
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Date</th>
                <th className="px-4 py-3 text-left font-medium">Type</th>
                <th className="px-4 py-3 text-left font-medium">Reason</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Comment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {leaves.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3">{l.date}</td>
                  <td className="px-4 py-3">{l.leaveType}</td>
                  <td className="px-4 py-3">{l.reason}</td>
                  <td className="px-4 py-3 capitalize font-medium">{l.status}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                    {l.hrComment || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

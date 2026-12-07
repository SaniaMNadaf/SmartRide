import { useState } from 'react';
import { Pencil, Search, UserPlus, X } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO } from '../../data/adminMockData.js';

const EMPTY_STUDENT_FORM = {
  name: '',
  usn: '',
  department: '',
  year: '1st Year',
  email: '',
  defaultStop: 'KSRTC Bus Stand',
};

export default function AdminManageStudentsPage() {
  const { students, saveStudent, toggleStudentActive } = useAdminPortal();

  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingUsn, setEditingUsn] = useState(null);
  const [formData, setFormData] = useState(EMPTY_STUDENT_FORM);
  const [feedbackError, setFeedbackError] = useState('');

  const query = searchQuery.trim().toLowerCase();
  const filteredStudents = students.filter(
    (student) =>
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.usn.toLowerCase().includes(query),
  );

  const openAddForm = () => {
    setEditingUsn(null);
    setFormData(EMPTY_STUDENT_FORM);
    setFeedbackError('');
    setFormOpen(true);
  };

  const openEditForm = (student) => {
    setEditingUsn(student.usn);
    setFormData({
      name: student.name,
      usn: student.usn,
      department: student.department,
      year: student.year,
      email: student.email,
      defaultStop: student.defaultStop,
    });
    setFeedbackError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingUsn(null);
    setFeedbackError('');
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    const result = await saveStudent(formData, editingUsn);
    if (!result.ok) {
      setFeedbackError(result.error);
      return;
    }
    closeForm();
  };

  return (
    <AdminLayout
      headerBadge={
        <StatusBadge tone="primary" className="hidden sm:inline-flex tabular-nums">
          {students.length} Students Registered
        </StatusBadge>
      }
    >
      {/* Page Title + Add Student Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Manage Students
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Student Commuter Directory &amp; Pickup Preferences
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          leftIcon={UserPlus}
          onClick={openAddForm}
          className="shrink-0"
        >
          Add Student
        </Button>
      </div>

      {feedbackError && (
        <AlertBanner
          variant="error"
          message={feedbackError}
          onDismiss={() => setFeedbackError('')}
        />
      )}

      {/* Add / Edit Student Form Panel */}
      {formOpen && (
        <section
          aria-label="Add or Edit Student Form"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-md lg:p-gutter-lg shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-navy-blue">
              {editingUsn ? `Edit ${formData.name}` : 'Add Student'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close student form"
              className="w-9 h-9 inline-flex items-center justify-center rounded-DEFAULT text-on-surface-variant hover:bg-surface-container"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md"
          >
            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-student-name"
                className="font-label text-label-md text-navy-blue"
              >
                Full Name
              </label>
              <input
                id="input-student-name"
                type="text"
                required
                placeholder="e.g. Aarav Gowda"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-student-usn"
                className="font-label text-label-md text-navy-blue"
              >
                USN (Unique Student ID)
              </label>
              <input
                id="input-student-usn"
                type="text"
                required
                placeholder="e.g. 4PS24CI040"
                value={formData.usn}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, usn: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-student-dept"
                className="font-label text-label-md text-navy-blue"
              >
                Department
              </label>
              <input
                id="input-student-dept"
                type="text"
                required
                placeholder="e.g. Computer Science (AI & ML)"
                value={formData.department}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, department: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-student-year"
                className="font-label text-label-md text-navy-blue"
              >
                Year
              </label>
              <select
                id="input-student-year"
                value={formData.year}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, year: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-student-email"
                className="font-label text-label-md text-navy-blue"
              >
                College Email
              </label>
              <input
                id="input-student-email"
                type="email"
                required
                placeholder="e.g. aarav.4ps24ci040@pesce.ac.in"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-student-stop"
                className="font-label text-label-md text-navy-blue"
              >
                Default Pickup Stop
              </label>
              <select
                id="input-student-stop"
                value={formData.defaultStop}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    defaultStop: e.target.value,
                  }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              >
                <option value="KSRTC Bus Stand">KSRTC Bus Stand</option>
                <option value="Park / Court Stop">Park / Court Stop</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-gutter-sm pt-1">
              <Button type="button" variant="secondary" size="sm" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Student
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Search Bar + Student List */}
      <section
        aria-label="Registered Students"
        className="bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search students by name or USN"
              placeholder="Search by student name or USN (e.g. Aarav, 4PS24CI040)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-11 pl-9 pr-3 rounded-md border border-outline-variant bg-surface-container-low font-body text-body-md text-navy-blue placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
            />
          </div>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            Showing {filteredStudents.length} of {students.length} students
          </span>
        </div>

        {filteredStudents.length > 0 ? (
          <div className="flex flex-col divide-y divide-outline-variant">
            {filteredStudents.map((student) => (
              <article
                key={student.usn}
                className="py-gutter-md first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <span className="font-title text-title-md text-navy-blue">
                      {student.name}
                    </span>
                    <span className="font-mono text-mono-sm text-accent-blue tabular-nums">
                      {student.usn}
                    </span>
                    <StatusBadge
                      tone={student.confirmedToday ? 'success' : 'neutral'}
                      dot={student.confirmedToday}
                    >
                      {student.confirmedToday
                        ? 'Pickup Confirmed Today'
                        : 'Not Confirmed Today'}
                    </StatusBadge>
                  </div>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {student.department} • {student.year}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant break-words">
                    {student.email} • Stop: {student.defaultStop}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <StatusBadge tone={student.active ? 'primary' : 'neutral'}>
                    {student.active ? 'Active' : 'Inactive'}
                  </StatusBadge>

                  <button
                    type="button"
                    onClick={() => openEditForm(student)}
                    className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface text-navy-blue hover:bg-surface-container font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Pencil className="w-3.5 h-3.5 text-accent-blue" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleStudentActive(student.usn)}
                    className={`min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border font-label text-label-md focus-visible:outline-none focus-visible:ring-2 ${
                      student.active
                        ? 'border-error/30 bg-surface text-error hover:bg-error-container focus-visible:ring-error'
                        : 'border-success/40 bg-surface text-success hover:bg-success-container focus-visible:ring-success'
                    }`}
                  >
                    <span>{student.active ? 'Deactivate' : 'Activate'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
            No students match your search query.
          </p>
        )}
      </section>
    </AdminLayout>
  );
}

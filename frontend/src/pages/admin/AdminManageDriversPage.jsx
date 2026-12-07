import { useState } from 'react';
import { Pencil, Search, UserPlus, X } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO } from '../../data/adminMockData.js';

const EMPTY_DRIVER_FORM = {
  name: '',
  driverId: '',
  mobile: '',
  email: '',
  password: '',
  assignedBusCode: '',
};

const DRIVER_STATUS_META = {
  ontrip: { label: 'On Trip', tone: 'primary' },
  available: { label: 'Available', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
};

export default function AdminManageDriversPage() {
  const {
    buses,
    drivers,
    assignDriverToBus,
    saveDriver,
    toggleDriverActive,
  } = useAdminPortal();

  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingDriverId, setEditingDriverId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_DRIVER_FORM);
  const [feedbackError, setFeedbackError] = useState('');

  const query = searchQuery.trim().toLowerCase();
  const filteredDrivers = drivers.filter(
    (driver) =>
      !query ||
      driver.name.toLowerCase().includes(query) ||
      driver.driverId.toLowerCase().includes(query),
  );

  const openAddForm = () => {
    setEditingDriverId(null);
    setFormData(EMPTY_DRIVER_FORM);
    setFeedbackError('');
    setFormOpen(true);
  };

  const openEditForm = (driver) => {
    setEditingDriverId(driver.driverId);
    setFormData({
      name: driver.name,
      driverId: driver.driverId,
      mobile: driver.mobile,
      email: `${driver.driverId.toLowerCase()}@pesce.ac.in`,
      password: '',
      assignedBusCode: driver.assignedBusCode || '',
    });
    setFeedbackError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingDriverId(null);
    setFeedbackError('');
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    const result = await saveDriver(formData, editingDriverId);
    if (!result.ok) {
      setFeedbackError(result.error);
      return;
    }
    closeForm();
  };

  const handleInlineBusChange = (driver, nextBusCode) => {
    if (!nextBusCode) {
      if (driver.assignedBusCode) {
        assignDriverToBus(driver.assignedBusCode, '');
      }
      setFeedbackError('');
      return;
    }

    const targetBus = buses.find((b) => b.busCode === nextBusCode);
    if (targetBus && targetBus.driverId && targetBus.driverId !== driver.driverId) {
      setFeedbackError(
        `${nextBusCode} is already assigned to another driver. Unassign it before assigning ${driver.name}.`,
      );
      return;
    }

    if (driver.assignedBusCode && driver.assignedBusCode !== nextBusCode) {
      assignDriverToBus(driver.assignedBusCode, '');
    }

    const result = assignDriverToBus(nextBusCode, driver.driverId);
    if (!result.ok) {
      setFeedbackError(result.error);
    } else {
      setFeedbackError('');
    }
  };

  return (
    <AdminLayout
      headerBadge={
        <StatusBadge tone="primary" className="hidden sm:inline-flex tabular-nums">
          {drivers.length} Drivers Registered
        </StatusBadge>
      }
    >
      {/* Page Title + Add New Driver Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Manage Drivers
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Driver Roster, Bus Assignments &amp; Accounts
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
          Add New Driver
        </Button>
      </div>

      {feedbackError && (
        <AlertBanner
          variant="error"
          message={feedbackError}
          onDismiss={() => setFeedbackError('')}
        />
      )}

      {/* Add / Edit Driver Form Panel */}
      {formOpen && (
        <section
          aria-label="Add or Edit Driver Form"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-md lg:p-gutter-lg shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-navy-blue">
              {editingDriverId ? `Edit ${formData.name}` : 'Add New Driver'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close driver form"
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
                htmlFor="input-driver-name"
                className="font-label text-label-md text-navy-blue"
              >
                Full Name
              </label>
              <input
                id="input-driver-name"
                type="text"
                required
                placeholder="e.g. Rajesh Gowda"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-driver-id"
                className="font-label text-label-md text-navy-blue"
              >
                Driver ID
              </label>
              <input
                id="input-driver-id"
                type="text"
                required
                placeholder="e.g. DRV-1065"
                value={formData.driverId}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, driverId: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-driver-mobile"
                className="font-label text-label-md text-navy-blue"
              >
                Mobile Number
              </label>
              <input
                id="input-driver-mobile"
                type="tel"
                required
                placeholder="e.g. +91 98452 31065"
                value={formData.mobile}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, mobile: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-driver-username"
                className="font-label text-label-md text-navy-blue"
              >
                Login Email / Username
              </label>
              <input
                id="input-driver-username"
                type="email"
                placeholder="e.g. rajesh.drv1065@pesce.ac.in"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-driver-password"
                className="font-label text-label-md text-navy-blue"
              >
                Temporary Password
              </label>
              <input
                id="input-driver-password"
                type="password"
                placeholder="Set initial login password"
                value={formData.password}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, password: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-driver-bus"
                className="font-label text-label-md text-navy-blue"
              >
                Assigned Bus
              </label>
              <select
                id="input-driver-bus"
                value={formData.assignedBusCode}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    assignedBusCode: e.target.value,
                  }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
              >
                <option value="">Unassigned</option>
                {buses.map((bus) => (
                  <option key={bus.busCode} value={bus.busCode}>
                    {bus.busCode}
                    {bus.driverId && bus.driverId !== editingDriverId
                      ? ` (${bus.driverId})`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-gutter-sm pt-1">
              <Button type="button" variant="secondary" size="sm" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Driver
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Search Bar + Driver List */}
      <section
        aria-label="Registered Drivers"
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
              aria-label="Search drivers by name or Driver ID"
              placeholder="Search by driver name or Driver ID (e.g. Manjunath, DRV-1048)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-11 pl-9 pr-3 rounded-md border border-outline-variant bg-surface-container-low font-body text-body-md text-navy-blue placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
            />
          </div>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            Showing {filteredDrivers.length} of {drivers.length} drivers
          </span>
        </div>

        {filteredDrivers.length > 0 ? (
          <div className="flex flex-col divide-y divide-outline-variant">
            {filteredDrivers.map((driver) => {
              const statusMeta =
                DRIVER_STATUS_META[driver.status] ?? DRIVER_STATUS_META.available;
              const isInactive = driver.status === 'inactive';

              return (
                <article
                  key={driver.driverId}
                  className="py-gutter-md first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <span className="font-title text-title-md text-navy-blue">
                        {driver.name}
                      </span>
                      <span className="font-mono text-mono-sm text-accent-blue tabular-nums">
                        {driver.driverId}
                      </span>
                      <StatusBadge tone={statusMeta.tone} dot>
                        {statusMeta.label}
                      </StatusBadge>
                      <StatusBadge
                        tone={driver.status === 'ontrip' ? 'success' : 'neutral'}
                      >
                        {driver.status === 'ontrip' ? 'Active Trip' : 'Not on Trip'}
                      </StatusBadge>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {driver.mobile}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`bus-${driver.driverId}`}
                        className="font-label text-label-sm text-on-surface-variant"
                      >
                        Bus:
                      </label>
                      <select
                        id={`bus-${driver.driverId}`}
                        value={driver.assignedBusCode}
                        onChange={(e) =>
                          handleInlineBusChange(driver, e.target.value)
                        }
                        className="min-h-9 rounded-DEFAULT border border-outline-variant bg-surface px-2.5 py-1 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
                      >
                        <option value="">Unassigned</option>
                        {buses.map((bus) => (
                          <option key={bus.busCode} value={bus.busCode}>
                            {bus.busCode}
                            {bus.driverId && bus.driverId !== driver.driverId
                              ? ` (${bus.driverId})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditForm(driver)}
                      className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface text-navy-blue hover:bg-surface-container font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Pencil className="w-3.5 h-3.5 text-accent-blue" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleDriverActive(driver.driverId)}
                      className={`min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border font-label text-label-md focus-visible:outline-none focus-visible:ring-2 ${
                        isInactive
                          ? 'border-success/40 bg-surface text-success hover:bg-success-container focus-visible:ring-success'
                          : 'border-error/30 bg-surface text-error hover:bg-error-container focus-visible:ring-error'
                      }`}
                    >
                      <span>{isInactive ? 'Activate' : 'Deactivate'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
            No drivers match your search query.
          </p>
        )}
      </section>
    </AdminLayout>
  );
}

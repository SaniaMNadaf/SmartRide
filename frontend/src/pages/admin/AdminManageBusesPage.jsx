import { useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO } from '../../data/adminMockData.js';

const EMPTY_FORM = {
  busCode: '',
  registration: '',
  capacity: '52',
  driverId: '',
};

export default function AdminManageBusesPage() {
  const { buses, drivers, assignDriverToBus, saveBus, toggleBusActive } =
    useAdminPortal();

  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBusCode, setEditingBusCode] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [feedbackError, setFeedbackError] = useState('');

  const query = searchQuery.trim().toLowerCase();
  const filteredBuses = buses.filter(
    (bus) =>
      !query ||
      bus.busCode.toLowerCase().includes(query) ||
      bus.registration.toLowerCase().includes(query),
  );

  const openAddForm = () => {
    setEditingBusCode(null);
    setFormData(EMPTY_FORM);
    setFeedbackError('');
    setFormOpen(true);
  };

  const openEditForm = (bus) => {
    setEditingBusCode(bus.busCode);
    setFormData({
      busCode: bus.busCode,
      registration: bus.registration,
      capacity: String(bus.capacity),
      driverId: bus.driverId || '',
    });
    setFeedbackError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingBusCode(null);
    setFeedbackError('');
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    const result = await saveBus(formData, editingBusCode);
    if (!result.ok) {
      setFeedbackError(result.error);
      return;
    }
    closeForm();
  };

  const handleInlineDriverChange = (busCode, nextDriverId) => {
    const result = assignDriverToBus(busCode, nextDriverId);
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
          {buses.length} Buses Registered
        </StatusBadge>
      }
    >
      {/* Page Title + Add New Bus Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Manage Buses
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Fleet Registry &amp; Driver Assignments
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          leftIcon={Plus}
          onClick={openAddForm}
          className="shrink-0"
        >
          Add New Bus
        </Button>
      </div>

      {feedbackError && (
        <AlertBanner
          variant="error"
          message={feedbackError}
          onDismiss={() => setFeedbackError('')}
        />
      )}

      {/* Add / Edit Bus Form Panel */}
      {formOpen && (
        <section
          aria-label="Add or Edit Bus Form"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-md lg:p-gutter-lg shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-navy-blue">
              {editingBusCode ? `Edit ${editingBusCode}` : 'Add New Bus'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close bus form"
              className="w-9 h-9 inline-flex items-center justify-center rounded-DEFAULT text-on-surface-variant hover:bg-surface-container"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md"
          >
            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-bus-number"
                className="font-label text-label-md text-navy-blue"
              >
                Bus Number
              </label>
              <input
                id="input-bus-number"
                type="text"
                required
                placeholder="e.g. BUS-118"
                value={formData.busCode}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, busCode: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-reg-number"
                className="font-label text-label-md text-navy-blue"
              >
                Registration Number
              </label>
              <input
                id="input-reg-number"
                type="text"
                required
                placeholder="e.g. KA-11-F-2072"
                value={formData.registration}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, registration: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-capacity"
                className="font-label text-label-md text-navy-blue"
              >
                Bus Capacity (Seats)
              </label>
              <input
                id="input-capacity"
                type="number"
                min="15"
                max="80"
                required
                placeholder="e.g. 52"
                value={formData.capacity}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, capacity: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-mono text-mono-sm text-navy-blue tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="input-driver"
                className="font-label text-label-md text-navy-blue"
              >
                Assigned Driver
              </label>
              <select
                id="input-driver"
                value={formData.driverId}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, driverId: e.target.value }))
                }
                className="min-h-11 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-navy-blue focus:border-primary focus:ring-primary"
              >
                <option value="">Unassigned</option>
                {drivers.map((driver) => (
                  <option key={driver.driverId} value={driver.driverId}>
                    {driver.name}
                    {driver.assignedBusCode &&
                    driver.assignedBusCode !== editingBusCode
                      ? ` (${driver.assignedBusCode})`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-gutter-sm pt-1">
              <Button type="button" variant="secondary" size="sm" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Bus
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Search Bar + Bus List */}
      <section
        aria-label="Registered Buses"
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
              aria-label="Search buses by bus number or registration number"
              placeholder="Search by bus number or registration (e.g. BUS-104, KA-11)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-11 pl-9 pr-3 rounded-md border border-outline-variant bg-surface-container-low font-body text-body-md text-navy-blue placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
            />
          </div>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            Showing {filteredBuses.length} of {buses.length} buses
          </span>
        </div>

        {filteredBuses.length > 0 ? (
          <div className="flex flex-col divide-y divide-outline-variant">
            {filteredBuses.map((bus) => {
              const isActive = bus.status === 'active';
              return (
                <article
                  key={bus.busCode}
                  className="py-gutter-md first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
                        {bus.busCode}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        {bus.registration}
                      </span>
                      <StatusBadge tone={isActive ? 'success' : 'neutral'} dot>
                        {isActive ? 'Active' : 'Inactive'}
                      </StatusBadge>
                      <StatusBadge tone={bus.onActiveTrip ? 'primary' : 'neutral'}>
                        {bus.onActiveTrip ? 'On Active Trip' : 'Standby (No Active Trip)'}
                      </StatusBadge>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      Capacity: {bus.capacity} seats (Admin record)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`driver-${bus.busCode}`}
                        className="font-label text-label-sm text-on-surface-variant"
                      >
                        Driver:
                      </label>
                      <select
                        id={`driver-${bus.busCode}`}
                        value={bus.driverId}
                        onChange={(e) =>
                          handleInlineDriverChange(bus.busCode, e.target.value)
                        }
                        className="min-h-9 rounded-DEFAULT border border-outline-variant bg-surface px-2.5 py-1 font-label text-label-md text-navy-blue focus:border-primary focus:ring-primary"
                      >
                        <option value="">Unassigned</option>
                        {drivers.map((driver) => (
                          <option key={driver.driverId} value={driver.driverId}>
                            {driver.name}
                            {driver.assignedBusCode &&
                            driver.assignedBusCode !== bus.busCode
                              ? ` (${driver.assignedBusCode})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditForm(bus)}
                      className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface text-navy-blue hover:bg-surface-container font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Pencil className="w-3.5 h-3.5 text-accent-blue" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleBusActive(bus.busCode)}
                      className={`min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT border font-label text-label-md focus-visible:outline-none focus-visible:ring-2 ${
                        isActive
                          ? 'border-error/30 bg-surface text-error hover:bg-error-container focus-visible:ring-error'
                          : 'border-success/40 bg-surface text-success hover:bg-success-container focus-visible:ring-success'
                      }`}
                    >
                      <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
            No buses match your search query.
          </p>
        )}
      </section>
    </AdminLayout>
  );
}

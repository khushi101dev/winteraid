import { useMemo, useRef, useState } from 'react'
import './NGODashboard.css'

const navigationItems = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'donations', label: 'Donations', icon: 'donations' },
  { id: 'inventory', label: 'Inventory', icon: 'inventory' },
  { id: 'requests', label: 'Shelter Requests', icon: 'requests' },
  { id: 'allocations', label: 'Allocations', icon: 'allocations' },
  { id: 'deliveries', label: 'Deliveries', icon: 'deliveries' },
]

const initialInventory = [
  { resource: 'Blankets', conditionQuantities: { New: 680, Good: 0, 'Gently Used': 0 }, updated: '19 Dec 2026' },
  { resource: 'Jackets', conditionQuantities: { New: 0, Good: 420, 'Gently Used': 0 }, updated: '18 Dec 2026' },
  { resource: 'Sweaters', conditionQuantities: { New: 0, Good: 310, 'Gently Used': 0 }, updated: '17 Dec 2026' },
  { resource: 'Winter Kits', conditionQuantities: { New: 280, Good: 0, 'Gently Used': 0 }, updated: '16 Dec 2026' },
]

const inventoryConditions = ['New', 'Good', 'Gently Used']
const getInventoryQuantity = (item) => inventoryConditions.reduce(
  (total, condition) => total + (item.conditionQuantities[condition] ?? 0),
  0,
)

const initialDonations = [
  { id: 'DON-2481', resource: 'Blankets', quantity: 200, condition: 'New', date: 'Dec 19, 2026' },
  { id: 'DON-2480', resource: 'Jackets', quantity: 150, condition: 'Good', date: 'Dec 18, 2026' },
  { id: 'DON-2479', resource: 'Sweaters', quantity: 100, condition: 'Good', date: 'Dec 17, 2026' },
  { id: 'DON-2478', resource: 'Winter Kits', quantity: 798, condition: 'New', date: 'Dec 16, 2026' },
]

const initialDonatedTotal = initialDonations.reduce((total, donation) => total + donation.quantity, 0)
const priorityCounts = [
  { priority: 'Critical', count: 8, color: '#e64b45' },
  { priority: 'High', count: 7, color: '#f39232' },
  { priority: 'Medium', count: 6, color: '#f5bc3d' },
  { priority: 'Low', count: 3, color: '#3298dc' },
]
const initialActivities = [
  { id: 'ACT-1', description: 'New donation received: 200 blankets.', timestamp: '2 hours ago', icon: 'donations' },
  { id: 'ACT-2', description: 'Delivery #D-1042 dispatched.', timestamp: '3 hours ago', icon: 'deliveries' },
  { id: 'ACT-3', description: 'Shelter request approved: Riverside Shelter.', timestamp: '4 hours ago', icon: 'requests' },
]
const weeklyDonationValues = [120, 185, 160, 240, 210, 290]
const demoDeliveriesInProgress = 12

const initialShelterRequests = [
  { id: 'SR-1001', shelter: 'Northside Community Shelter', resource: 'Blankets', quantity: 60, priority: 'Critical', status: 'Pending', deliveryAddress: '', notes: '' },
  { id: 'SR-1002', shelter: 'Harbor Haven', resource: 'Winter Kits', quantity: 35, priority: 'High', status: 'Under Review', deliveryAddress: '', notes: '' },
  { id: 'SR-1003', shelter: 'Maple Street Shelter', resource: 'Jackets', quantity: 48, priority: 'Medium', status: 'Approved', deliveryAddress: '', notes: '' },
  { id: 'SR-1004', shelter: 'Riverside Outreach', resource: 'Sweaters', quantity: 24, priority: 'Low', status: 'Under Review', deliveryAddress: '', notes: '' },
]

const shelterRequestStatuses = ['Pending', 'Under Review', 'Approved', 'Rejected', 'Fulfilled']
const shelterRequestResources = ['Blankets', 'Jackets', 'Sweaters', 'Winter Kits']
const shelterRequestPriorities = ['Critical', 'High', 'Medium', 'Low']
const shelterRequestStorageKey = 'winteraid-demo-shelter-requests-v1'

function isValidShelterRequest(request) {
  return request
    && typeof request.id === 'string'
    && typeof request.shelter === 'string'
    && shelterRequestResources.includes(request.resource)
    && Number.isInteger(request.quantity)
    && request.quantity > 0
    && shelterRequestPriorities.includes(request.priority)
    && shelterRequestStatuses.includes(request.status)
    && typeof request.deliveryAddress === 'string'
    && typeof request.notes === 'string'
}

function readShelterRequests() {
  try {
    const savedRequests = window.localStorage.getItem(shelterRequestStorageKey)
    if (savedRequests === null) return { requests: initialShelterRequests, error: '' }

    const parsedRequests = JSON.parse(savedRequests)
    if (!Array.isArray(parsedRequests) || !parsedRequests.every(isValidShelterRequest)) {
      throw new Error('Stored shelter requests have an invalid format.')
    }

    return { requests: parsedRequests, error: '' }
  } catch (error) {
    console.error('Unable to load saved shelter requests from localStorage.', error)
    return {
      requests: initialShelterRequests,
      error: 'Saved requests could not be loaded. Showing the demo records instead.',
    }
  }
}

const initialAllocations = [
  { id: 'AL-1001', requestId: 'SR-1001', shelter: 'Northside Community Shelter', resource: 'Blankets', quantity: 40, date: '2026-12-18', status: 'Ready for Dispatch', notes: '', inventoryTracked: false, inventoryDeducted: false, conditionBreakdown: {} },
  { id: 'AL-1002', requestId: 'SR-1002', shelter: 'Harbor Haven', resource: 'Winter Kits', quantity: 20, date: '2026-12-17', status: 'In Transit', notes: '', inventoryTracked: false, inventoryDeducted: false, conditionBreakdown: {} },
  { id: 'AL-1003', requestId: 'SR-1003', shelter: 'Maple Street Shelter', resource: 'Jackets', quantity: 32, date: '2026-12-16', status: 'Completed', notes: '', inventoryTracked: false, inventoryDeducted: false, conditionBreakdown: {} },
]

const allocationStatuses = ['Pending', 'Ready for Dispatch', 'In Transit', 'Completed', 'Cancelled']
const allocationStorageKey = 'winteraid-demo-allocations-v1'

function isValidInventoryRecord(item) {
  return item
    && shelterRequestResources.includes(item.resource)
    && typeof item.updated === 'string'
    && inventoryConditions.every((condition) => Number.isInteger(item.conditionQuantities?.[condition])
      && item.conditionQuantities[condition] >= 0)
}

function isValidAllocationRecord(allocation) {
  return allocation
    && typeof allocation.id === 'string'
    && typeof allocation.shelter === 'string'
    && shelterRequestResources.includes(allocation.resource)
    && Number.isInteger(allocation.quantity)
    && allocation.quantity > 0
    && /^\d{4}-\d{2}-\d{2}$/.test(allocation.date)
    && allocationStatuses.includes(allocation.status)
    && typeof allocation.notes === 'string'
    && typeof allocation.inventoryTracked === 'boolean'
    && typeof allocation.inventoryDeducted === 'boolean'
    && allocation.conditionBreakdown
    && inventoryConditions.every((condition) => Number.isInteger(allocation.conditionBreakdown[condition] ?? 0)
      && (allocation.conditionBreakdown[condition] ?? 0) >= 0)
}

function readAllocationState() {
  try {
    const savedState = window.localStorage.getItem(allocationStorageKey)
    if (savedState === null) {
      return { allocations: initialAllocations, inventory: initialInventory, error: '' }
    }

    const parsedState = JSON.parse(savedState)
    if (!Array.isArray(parsedState.allocations)
      || !parsedState.allocations.every(isValidAllocationRecord)
      || !Array.isArray(parsedState.inventory)
      || !parsedState.inventory.every(isValidInventoryRecord)) {
      throw new Error('Stored allocation data has an invalid format.')
    }

    return { allocations: parsedState.allocations, inventory: parsedState.inventory, error: '' }
  } catch (error) {
    console.error('Unable to load saved allocations from localStorage.', error)
    return {
      allocations: initialAllocations,
      inventory: initialInventory,
      error: 'Saved allocation data could not be loaded. Showing the demo records instead.',
    }
  }
}

function formatAllocationDate(date) {
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(year, month - 1, day))
}

function getLocalDateISO() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function deductInventory(inventory, resource, quantity) {
  const item = inventory.find((entry) => entry.resource === resource)
  if (!item || getInventoryQuantity(item) < quantity) return null

  let remaining = quantity
  const conditionBreakdown = {}
  const updatedDate = formatAllocationDate(getLocalDateISO())
  const nextInventory = inventory.map((entry) => {
    if (entry.resource !== resource) return entry

    const conditionQuantities = { ...entry.conditionQuantities }
    for (const condition of inventoryConditions) {
      const deduction = Math.min(conditionQuantities[condition] ?? 0, remaining)
      conditionQuantities[condition] = (conditionQuantities[condition] ?? 0) - deduction
      conditionBreakdown[condition] = deduction
      remaining -= deduction
    }
    return { ...entry, conditionQuantities, updated: updatedDate }
  })

  return { inventory: nextInventory, conditionBreakdown }
}

function restoreInventory(inventory, resource, conditionBreakdown) {
  const updatedDate = formatAllocationDate(getLocalDateISO())
  return inventory.map((entry) => {
    if (entry.resource !== resource) return entry
    const conditionQuantities = { ...entry.conditionQuantities }
    for (const condition of inventoryConditions) {
      conditionQuantities[condition] = (conditionQuantities[condition] ?? 0)
        + (conditionBreakdown[condition] ?? 0)
    }
    return { ...entry, conditionQuantities, updated: updatedDate }
  })
}

const deliveries = [
  {
    id: 'D-1042',
    shelter: 'Riverside Shelter',
    resource: 'Blankets',
    quantity: 200,
    status: 'In Transit',
    timeline: [
      { stage: 'Request Received', timestamp: '19 Dec 2026 · 08:20' },
      { stage: 'Allocated', timestamp: '19 Dec 2026 · 09:05' },
      { stage: 'Dispatched', timestamp: '19 Dec 2026 · 10:15' },
      { stage: 'In Transit', timestamp: '19 Dec 2026 · 10:40' },
    ],
  },
  {
    id: 'D-1043',
    shelter: 'Hope Center',
    resource: 'Jackets',
    quantity: 150,
    status: 'Pending',
    timeline: [
      { stage: 'Request Received', timestamp: '19 Dec 2026 · 09:10' },
      { stage: 'Allocated', timestamp: '19 Dec 2026 · 10:00' },
    ],
  },
  {
    id: 'D-1044',
    shelter: 'Mountain Shelter',
    resource: 'Winter Kits',
    quantity: 100,
    status: 'Delivered',
    timeline: [
      { stage: 'Request Received', timestamp: '18 Dec 2026 · 07:45' },
      { stage: 'Allocated', timestamp: '18 Dec 2026 · 08:30' },
      { stage: 'Dispatched', timestamp: '18 Dec 2026 · 09:10' },
      { stage: 'In Transit', timestamp: '18 Dec 2026 · 09:35' },
      { stage: 'Delivered', timestamp: '18 Dec 2026 · 12:40' },
    ],
  },
]

const deliveryStages = ['Request Received', 'Allocated', 'Dispatched', 'In Transit', 'Delivered']
const deliveryStageByStatus = { Pending: 1, 'In Transit': 3, Delivered: 4 }

const sectionTitles = Object.fromEntries(
  navigationItems.map(({ id, label }) => [id, label]),
)

const iconShapes = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  donations: <><path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" /><path d="M4 7.5V17l8 4 8-4V7.5M12 12v9" /></>,
  inventory: <><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" /><path d="m4.5 7.8 7.5 4.3 7.5-4.3M12 12v9" /></>,
  requests: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
  allocations: <><path d="M7 7h13v13H7z" /><path d="M4 17H3V4h13v1M10 13l2 2 4-4" /></>,
  deliveries: <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" /><circle cx="7.5" cy="18.5" r="1.5" /><circle cx="17.5" cy="18.5" r="1.5" /></>,
  snowflake: <><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7" /><path d="m8.5 4 3.5 3.5L15.5 4M8.5 20l3.5-3.5 3.5 3.5" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
  activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
  coat: <><path d="M8 4 4 7l-2 6 4 1 1-3v10h10V11l1 3 4-1-2-6-4-3-3 2-2-2-3 2-2-2Z" /><path d="M12 6v15M10 10h.01M10 14h.01M10 18h.01" /></>,
  support: <><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="12" width="4" height="7" rx="2" /><rect x="17" y="12" width="4" height="7" rx="2" /><path d="M19 19a7 7 0 0 1-7 3h-1" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
}

function Icon({ name, className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconShapes[name]}
    </svg>
  )
}

function DemoLabel({ subtle = false }) {
  return <span className={subtle ? 'ngo-demo-label ngo-demo-label--subtle' : 'ngo-demo-label'}>DEMO DATA</span>
}

function Panel({ title, description, action, children, className = '' }) {
  return (
    <section className={`ngo-panel ${className}`}>
      <div className="ngo-panel__header">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function StatusBadge({ children }) {
  const normalized = children.toLowerCase().replaceAll(' ', '-')
  return <span className={`ngo-status ngo-status--${normalized}`}>{children}</span>
}

function ResponsiveTable({ children, label }) {
  return (
    <div className="ngo-table-scroll" role="region" aria-label={label} tabIndex="0">
      <table className="ngo-table">{children}</table>
    </div>
  )
}

function InventoryTable({ inventory }) {
  return (
    <ResponsiveTable label="Inventory records">
      <thead>
        <tr>
          <th scope="col">Resource name</th>
          {inventoryConditions.map((condition) => <th scope="col" key={condition}>{condition}</th>)}
          <th scope="col">Available total</th>
          <th scope="col">Last updated</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {inventory.map((item) => {
          const quantity = getInventoryQuantity(item)
          const status = quantity === 0 ? 'Out of Stock' : quantity < 30 ? 'Low Stock' : 'Available'
          return (
            <tr key={item.resource}>
              <td className="ngo-table__primary">{item.resource}</td>
              {inventoryConditions.map((condition) => (
                <td key={condition}>{(item.conditionQuantities[condition] ?? 0).toLocaleString()}</td>
              ))}
              <td>{quantity.toLocaleString()} units</td>
              <td>{item.updated}</td>
              <td><StatusBadge>{status}</StatusBadge></td>
            </tr>
          )
        })}
      </tbody>
    </ResponsiveTable>
  )
}

function ResourceDistributionChart({ inventory }) {
  const categories = ['Blankets', 'Jackets', 'Sweaters', 'Winter Kits']
  const quantities = categories.map((resource) => (
    getInventoryQuantity(inventory.find((item) => item.resource === resource) ?? { conditionQuantities: {} })
  ))
  const scaleMax = Math.max(750, Math.ceil(Math.max(...quantities) / 250) * 250)
  const chartLeft = 37
  const chartTop = 20
  const chartBottom = 94
  const chartHeight = chartBottom - chartTop
  const chartWidth = 305
  const chartPositions = [72, 143, 214, 285]
  const barWidth = 36
  const ticks = Array.from({ length: 4 }, (_, index) => (scaleMax / 3) * index)

  return (
    <Panel title="Resource distribution" description="Available quantities by resource" action={<DemoLabel subtle />}>
      <div className="ngo-chart-wrap ngo-chart-wrap--compact" role="region" aria-label="Resource distribution chart" tabIndex="0">
        <svg
          className="ngo-chart ngo-chart--resource"
          viewBox="0 0 360 130"
          role="img"
          aria-labelledby="ngo-resource-chart-title ngo-resource-chart-description"
        >
          <title id="ngo-resource-chart-title">Available resource quantities</title>
          <desc id="ngo-resource-chart-description">Illustrative demo inventory for blankets, jackets, sweaters and winter kits.</desc>
          {ticks.map((tick) => {
            const y = chartBottom - (tick / scaleMax) * chartHeight
            return (
              <g key={tick}>
                <line className="ngo-chart__grid-line" x1={chartLeft} y1={y} x2={chartLeft + chartWidth} y2={y} />
                <text className="ngo-chart__axis-label" x="30" y={y + 3} textAnchor="end">{tick}</text>
              </g>
            )
          })}
          {categories.map((resource, index) => {
            const quantity = quantities[index]
            const barHeight = (quantity / scaleMax) * chartHeight
            const x = chartPositions[index] - barWidth / 2
            const y = chartBottom - barHeight
            return (
              <g key={resource}>
                <rect className="ngo-chart__bar" x={x} y={y} width={barWidth} height={barHeight} rx="3" />
                <text className="ngo-chart__value-label" x={chartPositions[index]} y={y - 6} textAnchor="middle">{quantity}</text>
                <text className="ngo-chart__category-label" x={chartPositions[index]} y="116" textAnchor="middle">{resource}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </Panel>
  )
}

function DonationTrendsChart({ totalDonated }) {
  const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6']
  const additionalDonations = totalDonated - initialDonatedTotal
  const values = weeklyDonationValues.map((value, index) => (
    index === weeklyDonationValues.length - 1 ? value + additionalDonations : value
  ))
  const scaleMax = Math.max(300, Math.ceil(Math.max(...values) / 100) * 100)
  const chartLeft = 34
  const chartRight = 350
  const chartTop = 22
  const chartBottom = 94
  const points = values.map((value, index) => ({
    x: chartLeft + ((chartRight - chartLeft) * index) / (values.length - 1),
    y: chartBottom - (value / scaleMax) * (chartBottom - chartTop),
    value,
  }))
  const linePoints = points.map(({ x, y }) => `${x},${y}`).join(' ')
  const areaPath = `M ${points[0].x} ${chartBottom} ${points.map(({ x, y }) => `L ${x} ${y}`).join(' ')} L ${points[points.length - 1].x} ${chartBottom} Z`
  const ticks = Array.from({ length: 4 }, (_, index) => (scaleMax / 3) * index)

  return (
    <Panel title="Donation trends" description="Weekly donations · Demo data" action={<DemoLabel subtle />}>
      <div className="ngo-chart-wrap ngo-chart-wrap--compact" role="region" aria-label="Donation trends chart" tabIndex="0">
        <svg
          className="ngo-chart ngo-chart--donations"
          viewBox="0 0 360 130"
          role="img"
          aria-labelledby="ngo-donation-chart-title ngo-donation-chart-description"
        >
          <title id="ngo-donation-chart-title">Weekly donation activity</title>
          <desc id="ngo-donation-chart-description">{`Illustrative demo data for weekly donations: ${values.join(', ')} units.`}</desc>
          {ticks.map((tick) => {
            const y = chartBottom - (tick / scaleMax) * (chartBottom - chartTop)
            return (
              <g key={tick}>
                <line className="ngo-chart__grid-line" x1={chartLeft} y1={y} x2={chartRight} y2={y} />
                <text className="ngo-chart__axis-label" x="27" y={y + 3} textAnchor="end">{tick}</text>
              </g>
            )
          })}
          <path className="ngo-chart__area" d={areaPath} />
          <polyline className="ngo-chart__line" points={linePoints} />
          {points.map(({ x, y, value }, index) => (
            <g key={labels[index]}>
              <circle className="ngo-chart__point" cx={x} cy={y} r={index === points.length - 1 ? 4 : 3} />
              <title>{`${labels[index]}: ${value.toLocaleString()} demo units`}</title>
              <text className="ngo-chart__value-label" x={x} y={y - 7} textAnchor="middle">{value}</text>
              <text className="ngo-chart__week-label" x={x} y="116" textAnchor="middle">{labels[index]}</text>
            </g>
          ))}
        </svg>
      </div>
    </Panel>
  )
}

function RecentDonationsPanel({ donations, onSelectSection }) {
  return (
    <Panel
      title="Recent Donations"
      action={(
        <button className="ngo-text-action" type="button" onClick={() => onSelectSection('donations')}>
          View All <Icon name="arrowRight" />
        </button>
      )}
    >
      <ResponsiveTable label="Recent donations">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Resource</th>
            <th scope="col">Quantity</th>
            <th scope="col">Condition</th>
          </tr>
        </thead>
        <tbody>
          {donations.slice(0, 3).map((donation) => (
            <tr key={donation.id}>
              <td className="ngo-table__primary">{donation.date}</td>
              <td>{donation.resource}</td>
              <td>{donation.quantity.toLocaleString()}</td>
              <td><span className={`ngo-condition-badge ngo-condition-badge--${donation.condition.toLowerCase().replaceAll(' ', '-')}`}>{donation.condition}</span></td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
      <p className="ngo-table-footnote"><DemoLabel subtle /> Sample contributions only</p>
    </Panel>
  )
}

function ShelterPriorityPanel() {
  const total = priorityCounts.reduce((sum, item) => sum + item.count, 0)
  const radius = 43
  const circumference = 2 * Math.PI * radius
  const donutSegments = priorityCounts.reduce((segments, item) => {
    const previousSegment = segments[segments.length - 1]
    const offset = previousSegment ? previousSegment.offset + previousSegment.length : 0
    return [...segments, {
      item,
      offset,
      length: (item.count / total) * circumference,
    }]
  }, [])

  return (
    <Panel title="Shelter Request Priorities" description="Open demo requests by priority" action={<DemoLabel subtle />}>
      <div className="ngo-priority-donut">
        <svg viewBox="0 0 120 120" role="img" aria-labelledby="ngo-priority-title ngo-priority-description">
          <title id="ngo-priority-title">Shelter request priorities</title>
          <desc id="ngo-priority-description">Twenty-four demo requests: eight critical, seven high, six medium, and three low.</desc>
          {donutSegments.map(({ item, offset, length }) => (
              <circle
                key={item.priority}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="15"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
              />
          ))}
          <text className="ngo-priority-donut__total" x="60" y="59" textAnchor="middle">{total}</text>
          <text className="ngo-priority-donut__caption" x="60" y="73" textAnchor="middle">Total</text>
        </svg>
        <ul className="ngo-priority-legend">
          {priorityCounts.map((item) => (
            <li key={item.priority}>
              <span className="ngo-priority-legend__key" style={{ backgroundColor: item.color }} />
              <span>{item.priority}</span>
              <strong>{item.count}</strong>
            </li>
          ))}
        </ul>
      </div>
      <p className="ngo-table-footnote"><DemoLabel subtle /> Illustrative totals, not live requests</p>
    </Panel>
  )
}

function RecentActivityPanel({ activities, onSelectSection }) {
  return (
    <Panel
      title="Recent Activity"
      action={(
        <button className="ngo-text-action" type="button" onClick={() => onSelectSection('deliveries')}>
          View All <Icon name="arrowRight" />
        </button>
      )}
    >
      <ol className="ngo-activity-timeline">
        {activities.slice(0, 3).map((activity) => (
          <li key={activity.id}>
            <span className="ngo-activity-timeline__icon"><Icon name={activity.icon} /></span>
            <div>
              <strong>{activity.description}</strong>
              <time>{activity.timestamp}</time>
            </div>
          </li>
        ))}
      </ol>
      <p className="ngo-table-footnote"><DemoLabel subtle /> Sample activity</p>
    </Panel>
  )
}

function InventoryOverviewPanel({ inventory }) {
  const inventoryWithTotals = inventory.map((item) => ({ ...item, quantity: getInventoryQuantity(item) }))
  const maxQuantity = Math.max(...inventoryWithTotals.map((item) => item.quantity), 1)
  const iconForResource = { Blankets: 'layers', Jackets: 'coat', Sweaters: 'coat', 'Winter Kits': 'inventory' }

  return (
    <Panel title="Inventory Overview" description="Current stock status" action={<DemoLabel subtle />}>
      <div className="ngo-inventory-overview">
        {inventoryWithTotals.map((item) => {
          const status = item.quantity === 0 ? 'Out of Stock' : item.quantity < 100 ? 'Low Stock' : 'Available'
          return (
            <div className="ngo-inventory-overview__item" key={item.resource}>
              <span className="ngo-inventory-overview__icon"><Icon name={iconForResource[item.resource] ?? 'inventory'} /></span>
              <div className="ngo-inventory-overview__details">
                <strong>{item.resource}</strong>
                <span>{item.quantity.toLocaleString()} units</span>
                <div className="ngo-inventory-overview__track" role="progressbar" aria-label={`${item.resource} stock level`} aria-valuemin="0" aria-valuemax={maxQuantity} aria-valuenow={item.quantity}>
                  <span className={`ngo-inventory-overview__bar ngo-inventory-overview__bar--${status.toLowerCase().replaceAll(' ', '-')}`} style={{ width: `${(item.quantity / maxQuantity) * 100}%` }} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <div className="ngo-inventory-legend">
        <span><i className="ngo-inventory-legend__dot ngo-inventory-legend__dot--available" />Available</span>
        <span><i className="ngo-inventory-legend__dot ngo-inventory-legend__dot--low" />Low Stock</span>
        <span><i className="ngo-inventory-legend__dot ngo-inventory-legend__dot--out" />Out of Stock</span>
      </div>
    </Panel>
  )
}

function UpcomingDeliveriesPanel({ onSelectSection }) {
  return (
    <Panel
      title="Upcoming Deliveries"
      action={(
        <button className="ngo-text-action" type="button" onClick={() => onSelectSection('deliveries')}>
          View All <Icon name="arrowRight" />
        </button>
      )}
    >
      <ResponsiveTable label="Upcoming deliveries">
        <thead>
          <tr>
            <th scope="col">Delivery ID</th>
            <th scope="col">Shelter</th>
            <th scope="col">Resources</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((delivery) => (
            <tr key={delivery.id}>
              <td className="ngo-table__primary">{delivery.id}</td>
              <td>{delivery.shelter}</td>
              <td>{delivery.resource} ({delivery.quantity})</td>
              <td><StatusBadge>{delivery.status}</StatusBadge></td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
      <p className="ngo-table-footnote"><DemoLabel subtle /> Sample delivery records only</p>
    </Panel>
  )
}

function DeliveryWorkflow({ delivery }) {
  const currentStage = deliveryStageByStatus[delivery.status]
  const completion = delivery.status === 'Delivered' ? 100 : ((currentStage / deliveryStages.length) * 100)

  return (
    <Panel
      title="Delivery Progress"
      description={`Current stage for ${delivery.id} · ${delivery.status}`}
      action={<DemoLabel subtle />}
    >
      <div className="ngo-workflow-scroll" role="region" aria-label="Delivery workflow stages" tabIndex="0">
        <ol className="ngo-workflow">
          {deliveryStages.map((stage, index) => {
            const isCurrent = index === currentStage
            const isComplete = index < currentStage || delivery.status === 'Delivered'
            const state = isCurrent ? 'Current' : isComplete ? 'Complete' : 'Upcoming'
            return (
              <li
                className={`ngo-workflow__stage${isComplete ? ' ngo-workflow__stage--complete' : ''}${isCurrent ? ' ngo-workflow__stage--current' : ''}`}
                key={stage}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="ngo-workflow__node">
                  {isComplete && !isCurrent ? <Icon name="check" /> : index + 1}
                </span>
                <strong>{stage}</strong>
                <small>{state}</small>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="ngo-workflow-completion">
        <div className="ngo-workflow-completion__track" role="progressbar" aria-label="Delivery completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow={completion}>
          <span style={{ width: `${completion}%` }} />
        </div>
        <strong>{completion}% Complete</strong>
      </div>
      <p className="ngo-chart-caption"><DemoLabel subtle /> Workflow stages are illustrative and do not represent live tracking.</p>
    </Panel>
  )
}

function DeliveryTimeline() {
  return (
    <Panel title="Individual delivery timeline" description="Demo timestamps and progress by delivery" action={<DemoLabel subtle />}>
      <div className="ngo-timeline-list">
        {deliveries.map((delivery) => {
          const currentStage = deliveryStageByStatus[delivery.status]
          const progress = delivery.status === 'Delivered' ? 100 : ((currentStage + 1) / deliveryStages.length) * 100
          return (
            <article className="ngo-timeline-card" key={delivery.id}>
              <div className="ngo-timeline-card__header">
                <div>
                  <strong>{delivery.id}</strong>
                  <span>{delivery.shelter} · {delivery.resource} · {delivery.quantity} units</span>
                </div>
                <StatusBadge>{delivery.status}</StatusBadge>
              </div>
              <div
                className="ngo-timeline-card__progress"
                role="progressbar"
                aria-label={`${delivery.id} completion`}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={progress}
              >
                <span style={{ width: `${progress}%` }} />
              </div>
              <ol className="ngo-timeline">
                {deliveryStages.map((stage, index) => {
                  const event = delivery.timeline.find((entry) => entry.stage === stage)
                  const isCurrent = index === currentStage
                  const isComplete = index < currentStage || delivery.status === 'Delivered'
                  return (
                    <li
                      className={`ngo-timeline__step${isComplete ? ' ngo-timeline__step--complete' : ''}${isCurrent ? ' ngo-timeline__step--current' : ''}`}
                      key={stage}
                    >
                      <span className="ngo-timeline__marker">{isComplete && !isCurrent ? <Icon name="check" /> : null}</span>
                      <span className="ngo-timeline__stage">{stage}{isCurrent && <em>Current</em>}</span>
                      <time>{event?.timestamp ?? 'Awaiting update'}</time>
                    </li>
                  )
                })}
              </ol>
            </article>
          )
        })}
      </div>
    </Panel>
  )
}

function OverviewSection({ inventory, donations, totalDonated, activities, onSelectSection }) {
  const totalAvailable = inventory.reduce((total, item) => total + getInventoryQuantity(item), 0)
  const totalRequests = priorityCounts.reduce((sum, item) => sum + item.count, 0)
  const activeDelivery = deliveries.find((delivery) => delivery.status === 'In Transit') ?? deliveries[0]
  const metrics = [
    { label: 'Total Donated Resources', value: totalDonated, trend: '12%', icon: 'donations' },
    { label: 'Available Inventory', value: totalAvailable, trend: '8%', icon: 'inventory' },
    { label: 'Open Shelter Requests', value: totalRequests, trend: '5%', icon: 'requests' },
    { label: 'Deliveries in Progress', value: demoDeliveriesInProgress, trend: '3%', icon: 'deliveries' },
  ]

  return (
    <div className="ngo-overview">
      <section className="ngo-welcome-banner">
        <div className="ngo-welcome-banner__copy">
          <h1>Welcome back, Northstar Outreach!</h1>
          <p>Together, we can keep communities warm this winter.</p>
        </div>
        <span className="ngo-welcome-banner__mountains" aria-hidden="true" />
      </section>

      <div className="ngo-metrics">
        {metrics.map((metric) => (
          <article className="ngo-metric-card" key={metric.label}>
            <span className="ngo-metric-card__icon"><Icon name={metric.icon} /></span>
            <div className="ngo-metric-card__copy">
              <p className="ngo-metric-card__value">{metric.value.toLocaleString()}</p>
              <p className="ngo-metric-card__label">{metric.label}</p>
            </div>
            <span className="ngo-metric-card__change"><Icon name="arrow" /> {metric.trend}</span>
          </article>
        ))}
      </div>

      <div className="ngo-dashboard-row ngo-dashboard-row--analytics">
        <ResourceDistributionChart inventory={inventory} />
        <DonationTrendsChart totalDonated={totalDonated} />
        <DeliveryWorkflow delivery={activeDelivery} />
      </div>

      <div className="ngo-dashboard-row ngo-dashboard-row--activity">
        <RecentDonationsPanel donations={donations} onSelectSection={onSelectSection} />
        <ShelterPriorityPanel />
        <RecentActivityPanel activities={activities} onSelectSection={onSelectSection} />
      </div>

      <div className="ngo-dashboard-row ngo-dashboard-row--inventory">
        <InventoryOverviewPanel inventory={inventory} />
        <UpcomingDeliveriesPanel onSelectSection={onSelectSection} />
      </div>
    </div>
  )
}

function DonationSection({ inventory, donations, onAddDonation }) {
  const [resource, setResource] = useState('Blankets')
  const [quantity, setQuantity] = useState('')
  const [condition, setCondition] = useState('New')
  const [feedback, setFeedback] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const parsedQuantity = Number(quantity)
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setFeedback('Enter a whole number greater than zero.')
      return
    }

    onAddDonation({ resource, quantity: parsedQuantity, condition })
    setQuantity('')
    setFeedback(`${parsedQuantity} ${resource.toLowerCase()} added to demo inventory.`)
  }

  return (
    <div className="ngo-section-stack">
      <Panel title="Add a donation" description="Record an incoming resource contribution in this demo workspace.">
        <form className="ngo-donation-form" onSubmit={handleSubmit}>
          <label>
            <span>Resource type</span>
            <select value={resource} onChange={(event) => setResource(event.target.value)}>
              <option>Blankets</option>
              <option>Jackets</option>
              <option>Sweaters</option>
              <option>Winter Kits</option>
            </select>
          </label>
          <label>
            <span>Quantity</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              placeholder="Enter quantity"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Condition</span>
            <select value={condition} onChange={(event) => setCondition(event.target.value)}>
              <option>New</option>
              <option>Good</option>
              <option>Gently Used</option>
            </select>
          </label>
          <button className="ngo-button ngo-button--primary" type="submit">Add donation</button>
          {feedback && (
            <p className="ngo-form-feedback" role="status">
              <Icon name="check" />
              {feedback}
            </p>
          )}
        </form>
      </Panel>

      <Panel title="Donation history" description="Recent contributions recorded in the demo" action={<DemoLabel subtle />}>
        <ResponsiveTable label="Donation history">
          <thead>
            <tr>
              <th scope="col">Donation ID</th>
              <th scope="col">Resource</th>
              <th scope="col">Quantity</th>
              <th scope="col">Condition</th>
              <th scope="col">Date recorded</th>
            </tr>
          </thead>
          <tbody>
            {donations.map((donation) => (
              <tr key={donation.id}>
                <td className="ngo-table__primary">{donation.id}</td>
                <td>{donation.resource}</td>
                <td>{donation.quantity.toLocaleString()} units</td>
                <td>{donation.condition}</td>
                <td>{donation.date}</td>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
      </Panel>
      <p className="ngo-demo-disclaimer"><DemoLabel subtle /> Donation records are stored in page state only and will reset on refresh.</p>
      <Panel title="Inventory after donation" description="Updated demo stock after recorded donations" action={<DemoLabel subtle />}>
        <InventoryTable inventory={inventory} />
      </Panel>
    </div>
  )
}

function ShelterRequestModal({ mode, request, onClose, onSave }) {
  const isReadOnly = mode === 'view'
  const [form, setForm] = useState(() => ({
    shelter: request?.shelter ?? '',
    resource: request?.resource ?? 'Blankets',
    quantity: request?.quantity?.toString() ?? '',
    priority: request?.priority ?? 'Medium',
    deliveryAddress: request?.deliveryAddress ?? '',
    notes: request?.notes ?? '',
  }))
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const shelter = form.shelter.trim()
    const deliveryAddress = form.deliveryAddress.trim()
    const quantity = Number(form.quantity)
    if (!shelter || !deliveryAddress || !Number.isInteger(quantity) || quantity < 1) {
      setError('Enter a shelter name, delivery address, and a whole-number quantity greater than zero.')
      return
    }

    onSave({
      shelter,
      resource: form.resource,
      quantity,
      priority: form.priority,
      deliveryAddress,
      notes: form.notes.trim(),
    })
  }

  const title = mode === 'create'
    ? 'Create Shelter Request'
    : mode === 'edit' ? 'Edit Shelter Request' : 'Shelter Request Details'

  return (
    <div className="ngo-request-modal-layer">
      <button
        className="ngo-request-modal-backdrop"
        type="button"
        aria-label="Close shelter request dialog"
        onClick={onClose}
      />
      <section
        className="ngo-request-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ngo-request-modal-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
      >
        <header className="ngo-request-modal__header">
          <div>
            <p className="ngo-eyebrow">{isReadOnly ? 'REQUEST DETAILS' : 'SHELTER OPERATIONS'}</p>
            <h2 id="ngo-request-modal-title">{title}</h2>
          </div>
          <button className="ngo-icon-button" type="button" aria-label="Close dialog" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {isReadOnly && request && (
          <p className="ngo-request-modal__status">Current status: <StatusBadge>{request.status}</StatusBadge></p>
        )}
        <form className="ngo-request-form" onSubmit={handleSubmit}>
          <label>
            <span>Shelter Name</span>
            <input
              autoFocus={!isReadOnly}
              type="text"
              maxLength="120"
              value={form.shelter}
              onChange={(event) => setForm((current) => ({ ...current, shelter: event.target.value }))}
              required
              readOnly={isReadOnly}
            />
          </label>
          <label>
            <span>Resource Required</span>
            <select
              value={form.resource}
              onChange={(event) => setForm((current) => ({ ...current, resource: event.target.value }))}
              disabled={isReadOnly}
            >
              {shelterRequestResources.map((resource) => <option key={resource}>{resource}</option>)}
            </select>
          </label>
          <label>
            <span>Quantity Required</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.quantity}
              onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              required
              readOnly={isReadOnly}
            />
          </label>
          <label>
            <span>Priority</span>
            <select
              value={form.priority}
              onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
              disabled={isReadOnly}
            >
              {shelterRequestPriorities.map((priority) => <option key={priority}>{priority}</option>)}
            </select>
          </label>
          <label className="ngo-request-form__field--wide">
            <span>Delivery Address</span>
            <input
              type="text"
              maxLength="240"
              value={form.deliveryAddress}
              onChange={(event) => setForm((current) => ({ ...current, deliveryAddress: event.target.value }))}
              required
              readOnly={isReadOnly}
            />
          </label>
          <label className="ngo-request-form__field--wide">
            <span>Additional Notes <small>(optional)</small></span>
            <textarea
              rows="3"
              maxLength="1000"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              readOnly={isReadOnly}
            />
          </label>
          {error && <p className="ngo-request-form__error" role="alert">{error}</p>}
          <div className="ngo-request-form__actions">
            <button className="ngo-button ngo-button--secondary" type="button" onClick={onClose}>
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnly && (
              <button className="ngo-button ngo-button--primary" type="submit">
                {mode === 'edit' ? 'Save Changes' : 'Submit Request'}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  )
}

function RequestsSection({ requests, onCreateRequest, onEditRequest, onUpdateStatus, storageError }) {
  const [modal, setModal] = useState(null)

  function handleSave(requestDetails) {
    if (modal.mode === 'edit') onEditRequest(modal.request.id, requestDetails)
    else onCreateRequest(requestDetails)
    setModal(null)
  }

  return (
    <>
      <Panel
        title="Shelter requests"
        description="Requests submitted by partner shelters in the demo workspace"
        action={(
          <div className="ngo-request-panel-actions">
            <DemoLabel subtle />
            <button className="ngo-button ngo-button--primary ngo-create-request" type="button" onClick={() => setModal({ mode: 'create' })}>
              <Icon name="plus" /> Create Shelter Request
            </button>
          </div>
        )}
      >
        {storageError && <p className="ngo-request-storage-warning" role="alert">{storageError}</p>}
        <ResponsiveTable label="Shelter requests">
          <thead>
            <tr>
              <th scope="col">Shelter name</th>
              <th scope="col">Resource requested</th>
              <th scope="col">Quantity</th>
              <th scope="col">Priority</th>
              <th scope="col">Request status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td className="ngo-table__primary">{request.shelter}</td>
                <td>{request.resource}</td>
                <td>{request.quantity} units</td>
                <td><span className={`ngo-priority ngo-priority--${request.priority.toLowerCase()}`}>{request.priority}</span></td>
                <td><StatusBadge>{request.status}</StatusBadge></td>
                <td>
                  <div className="ngo-request-row-actions">
                    <button className="ngo-request-action" type="button" onClick={() => setModal({ mode: 'view', request })}>View</button>
                    <button className="ngo-request-action" type="button" onClick={() => setModal({ mode: 'edit', request })}>Edit</button>
                    <select
                      aria-label={`Update status for ${request.shelter}`}
                      value=""
                      onChange={(event) => onUpdateStatus(request.id, event.target.value)}
                    >
                      <option value="" disabled>Update Status</option>
                      {shelterRequestStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
        <p className="ngo-table-footnote"><DemoLabel subtle /> Sample records are demo data; changes are stored locally in this browser.</p>
      </Panel>
      {modal && (
        <ShelterRequestModal
          mode={modal.mode}
          request={modal.request}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </>
  )
}

function AllocationModal({ mode, allocation, requests, approvedRequests, inventory, onClose, onSave }) {
  const isReadOnly = mode === 'view'
  const linkedRequest = requests.find((request) => request.id === allocation?.requestId)
  const requestOptions = mode === 'create' || !linkedRequest || linkedRequest.status === 'Approved'
    ? approvedRequests
    : [linkedRequest, ...approvedRequests]
  const [form, setForm] = useState(() => ({
    requestId: allocation?.requestId ?? approvedRequests[0]?.id ?? '',
    resource: allocation?.resource ?? approvedRequests[0]?.resource ?? 'Blankets',
    quantity: allocation?.quantity?.toString() ?? '',
    date: allocation?.date ?? getLocalDateISO(),
    notes: allocation?.notes ?? '',
  }))
  const [error, setError] = useState('')
  const submittingRef = useRef(false)
  const selectedRequest = requests.find((request) => request.id === form.requestId)
  const inventoryItem = inventory.find((item) => item.resource === form.resource)
  const inventoryQuantity = inventoryItem ? getInventoryQuantity(inventoryItem) : 0
  const availableQuantity = mode === 'edit'
    && allocation?.inventoryDeducted
    && allocation.resource === form.resource
    ? inventoryQuantity + allocation.quantity
    : inventoryQuantity

  function handleSubmit(event) {
    event.preventDefault()
    const quantity = Number(form.quantity)
    if (!selectedRequest || (!isReadOnly && selectedRequest.status !== 'Approved')) {
      setError('Only approved shelter requests can be allocated.')
      return
    }
    if (selectedRequest.resource !== form.resource) {
      setError(`This shelter request is for ${selectedRequest.resource}. Select that resource to continue.`)
      return
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      setError('Enter a whole-number quantity greater than zero.')
      return
    }
    if (quantity > availableQuantity) {
      setError(`Only ${availableQuantity.toLocaleString()} units are currently available.`)
      return
    }

    if (submittingRef.current) return
    submittingRef.current = true
    const saveError = onSave({
      requestId: selectedRequest.id,
      shelter: selectedRequest.shelter,
      resource: form.resource,
      quantity,
      date: form.date,
      notes: form.notes.trim(),
    })
    if (saveError) {
      submittingRef.current = false
      setError(saveError)
    }
  }

  const title = mode === 'create'
    ? 'Create Allocation'
    : mode === 'edit' ? 'Edit Allocation' : 'Allocation Details'

  return (
    <div className="ngo-request-modal-layer">
      <button
        className="ngo-request-modal-backdrop"
        type="button"
        aria-label="Close allocation dialog"
        onClick={onClose}
      />
      <section
        className="ngo-request-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ngo-allocation-modal-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
      >
        <header className="ngo-request-modal__header">
          <div>
            <p className="ngo-eyebrow">{isReadOnly ? 'ALLOCATION DETAILS' : 'RESOURCE OPERATIONS'}</p>
            <h2 id="ngo-allocation-modal-title">{title}</h2>
          </div>
          <button className="ngo-icon-button" type="button" aria-label="Close dialog" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {isReadOnly && allocation && (
          <p className="ngo-request-modal__status">Current status: <StatusBadge>{allocation.status}</StatusBadge></p>
        )}
        {requestOptions.length === 0 && mode === 'create' && (
          <p className="ngo-request-storage-warning">No approved shelter requests are available for allocation.</p>
        )}
        <form className="ngo-request-form" onSubmit={handleSubmit}>
          <label>
            <span>Shelter Name</span>
            <select
              value={form.requestId}
              onChange={(event) => {
                const request = requests.find((item) => item.id === event.target.value)
                setForm((current) => ({
                  ...current,
                  requestId: event.target.value,
                  resource: request?.resource ?? current.resource,
                }))
              }}
              disabled={isReadOnly}
              required
            >
              <option value="" disabled>Select an approved request</option>
              {requestOptions.map((request) => (
                <option key={request.id} value={request.id}>
                  {request.shelter}{request.status !== 'Approved' ? ` · ${request.status}` : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Resource Required</span>
            <select
              value={form.resource}
              onChange={(event) => setForm((current) => ({ ...current, resource: event.target.value }))}
              disabled={isReadOnly}
            >
              {shelterRequestResources.map((resource) => <option key={resource}>{resource}</option>)}
            </select>
          </label>
          <label>
            <span>Available Inventory</span>
            <input type="text" value={`${availableQuantity.toLocaleString()} units`} readOnly />
          </label>
          <label>
            <span>Quantity to Allocate</span>
            <input
              type="number"
              min="1"
              max={availableQuantity}
              step="1"
              inputMode="numeric"
              value={form.quantity}
              onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              required
              readOnly={isReadOnly}
            />
          </label>
          <label>
            <span>Allocation Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
              required
              readOnly={isReadOnly}
            />
          </label>
          <label className="ngo-request-form__field--wide">
            <span>Allocation Notes <small>(optional)</small></span>
            <textarea
              rows="3"
              maxLength="1000"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              readOnly={isReadOnly}
            />
          </label>
          <p className="ngo-allocation-stock-note">Inventory is deducted from New, then Good, then Gently Used stock.</p>
          {error && <p className="ngo-request-form__error" role="alert">{error}</p>}
          <div className="ngo-request-form__actions">
            <button className="ngo-button ngo-button--secondary" type="button" onClick={onClose}>
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnly && (
              <button className="ngo-button ngo-button--primary" type="submit">
                {mode === 'edit' ? 'Save Changes' : 'Confirm Allocation'}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  )
}

function AllocationsSection({ allocations, inventory, requests, storageError, onCreateAllocation, onEditAllocation, onUpdateStatus }) {
  const [modal, setModal] = useState(null)
  const [statusError, setStatusError] = useState('')
  const approvedRequests = requests.filter((request) => request.status === 'Approved')

  function handleSave(allocationDetails) {
    const saveError = modal.mode === 'edit'
      ? onEditAllocation(modal.allocation.id, allocationDetails)
      : onCreateAllocation(allocationDetails)
    if (saveError) return saveError
    setModal(null)
    return ''
  }

  return (
    <>
      <Panel
        title="Resource allocations"
        description="Allocations prepared for approved shelter requests in this demo workspace"
        action={(
          <div className="ngo-request-panel-actions">
            <DemoLabel subtle />
            <button className="ngo-button ngo-button--primary ngo-create-request" type="button" onClick={() => setModal({ mode: 'create' })}>
              <Icon name="plus" /> Create Allocation
            </button>
          </div>
        )}
      >
        {storageError && <p className="ngo-request-storage-warning" role="alert">{storageError}</p>}
        {statusError && <p className="ngo-request-form__error ngo-allocation-status-error" role="alert">{statusError}</p>}
        <ResponsiveTable label="Resource allocations">
          <thead>
            <tr>
              <th scope="col">Shelter name</th>
              <th scope="col">Allocated resource</th>
              <th scope="col">Quantity</th>
              <th scope="col">Allocation date</th>
              <th scope="col">Allocation status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {allocations.map((allocation) => (
              <tr key={allocation.id}>
                <td className="ngo-table__primary">{allocation.shelter}</td>
                <td>{allocation.resource}</td>
                <td>{allocation.quantity.toLocaleString()} units</td>
                <td>{formatAllocationDate(allocation.date)}</td>
                <td><StatusBadge>{allocation.status}</StatusBadge></td>
                <td>
                  <div className="ngo-request-row-actions">
                    <button className="ngo-request-action" type="button" onClick={() => setModal({ mode: 'view', allocation })}>View Details</button>
                    <button className="ngo-request-action" type="button" onClick={() => setModal({ mode: 'edit', allocation })}>Edit</button>
                    <select
                      aria-label={`Update status for ${allocation.shelter} ${allocation.resource} allocation`}
                      value=""
                      onChange={(event) => setStatusError(onUpdateStatus(allocation.id, event.target.value))}
                    >
                      <option value="" disabled>Update Status</option>
                      {allocationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
        <p className="ngo-table-footnote"><DemoLabel subtle /> Existing allocations are demo records; new allocation and inventory changes are stored locally.</p>
      </Panel>
      {modal && (
        <AllocationModal
          mode={modal.mode}
          allocation={modal.allocation}
          requests={requests}
          approvedRequests={approvedRequests}
          inventory={inventory}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </>
  )
}

function DeliveriesSection() {
  const activeDelivery = deliveries.find((delivery) => delivery.status === 'In Transit') ?? deliveries[0]

  return (
    <>
      <DeliveryWorkflow delivery={activeDelivery} />
      <DeliveryTimeline />
      <Panel title="Delivery records" description="Sample delivery records for the demo workspace" action={<DemoLabel subtle />}>
        <ResponsiveTable label="Delivery records">
          <thead>
            <tr>
              <th scope="col">Delivery ID</th>
              <th scope="col">Shelter name</th>
              <th scope="col">Resource</th>
              <th scope="col">Quantity</th>
              <th scope="col">Delivery status</th>
            </tr>
          </thead>
          <tbody>
            {deliveries.map((delivery) => (
              <tr key={delivery.id}>
                <td className="ngo-table__primary">{delivery.id}</td>
                <td>{delivery.shelter}</td>
                <td>{delivery.resource}</td>
                <td>{delivery.quantity} units</td>
                <td><StatusBadge>{delivery.status}</StatusBadge></td>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
      </Panel>
    </>
  )
}

function NGODashboard({ onReturnHome }) {
  const [activeSection, setActiveSection] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [storedAllocationState] = useState(readAllocationState)
  const [inventory, setInventory] = useState(storedAllocationState.inventory)
  const [allocations, setAllocations] = useState(storedAllocationState.allocations)
  const [allocationStorageError, setAllocationStorageError] = useState(storedAllocationState.error)
  const [donations, setDonations] = useState(initialDonations)
  const [activities, setActivities] = useState(initialActivities)
  const [storedRequestState] = useState(readShelterRequests)
  const [shelterRequests, setShelterRequests] = useState(storedRequestState.requests)
  const [shelterRequestStorageError, setShelterRequestStorageError] = useState(storedRequestState.error)

  const totalDonated = useMemo(
    () => donations.reduce((total, donation) => total + donation.quantity, 0),
    [donations],
  )
  const openShelterRequestCount = shelterRequests.filter(
    (request) => request.status !== 'Rejected' && request.status !== 'Fulfilled',
  ).length

  function saveShelterRequests(nextRequests) {
    setShelterRequests(nextRequests)
    try {
      window.localStorage.setItem(shelterRequestStorageKey, JSON.stringify(nextRequests))
      setShelterRequestStorageError('')
    } catch (error) {
      console.error('Unable to save shelter requests to localStorage.', error)
      setShelterRequestStorageError('Changes are active for this session but could not be saved in this browser.')
    }
  }

  function createShelterRequest(requestDetails) {
    const request = {
      ...requestDetails,
      id: `SR-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      status: 'Pending',
    }
    saveShelterRequests([...shelterRequests, request])
  }

  function editShelterRequest(requestId, requestDetails) {
    saveShelterRequests(shelterRequests.map((request) => (
      request.id === requestId ? { ...request, ...requestDetails } : request
    )))
  }

  function updateShelterRequestStatus(requestId, status) {
    saveShelterRequests(shelterRequests.map((request) => (
      request.id === requestId ? { ...request, status } : request
    )))
  }

  function saveAllocationState(nextAllocations, nextInventory) {
    setAllocations(nextAllocations)
    setInventory(nextInventory)
    try {
      window.localStorage.setItem(allocationStorageKey, JSON.stringify({
        allocations: nextAllocations,
        inventory: nextInventory,
      }))
      setAllocationStorageError('')
      return ''
    } catch (error) {
      console.error('Unable to save allocation and inventory data to localStorage.', error)
      const message = 'Changes are active for this session but could not be saved in this browser.'
      setAllocationStorageError(message)
      return message
    }
  }

  function createAllocation(allocationDetails) {
    const request = shelterRequests.find((item) => item.id === allocationDetails.requestId)
    if (!request || request.status !== 'Approved') return 'Only approved shelter requests can be allocated.'
    if (request.resource !== allocationDetails.resource) return `This request is for ${request.resource}.`
    if (!Number.isInteger(allocationDetails.quantity) || allocationDetails.quantity < 1) {
      return 'Enter a whole-number quantity greater than zero.'
    }

    const deduction = deductInventory(inventory, allocationDetails.resource, allocationDetails.quantity)
    if (!deduction) return 'The requested quantity exceeds the available inventory.'

    const allocation = {
      ...allocationDetails,
      id: `AL-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      status: 'Pending',
      inventoryTracked: true,
      inventoryDeducted: true,
      conditionBreakdown: deduction.conditionBreakdown,
    }
    saveAllocationState([...allocations, allocation], deduction.inventory)
    return ''
  }

  function editAllocation(allocationId, allocationDetails) {
    const allocation = allocations.find((item) => item.id === allocationId)
    if (!allocation) return 'This allocation could not be found. Refresh and try again.'
    const request = shelterRequests.find((item) => item.id === allocationDetails.requestId)
    if (!request || request.status !== 'Approved') {
      return 'Only approved shelter requests can be allocated.'
    }
    if (request.resource !== allocationDetails.resource) return `This request is for ${request.resource}.`
    if (!Number.isInteger(allocationDetails.quantity) || allocationDetails.quantity < 1) {
      return 'Enter a whole-number quantity greater than zero.'
    }

    let nextInventory = inventory
    if (allocation.inventoryTracked && allocation.inventoryDeducted) {
      nextInventory = restoreInventory(nextInventory, allocation.resource, allocation.conditionBreakdown)
    }

    const inventoryTracked = allocation.inventoryTracked || allocation.status !== 'Cancelled'
    let conditionBreakdown = allocation.conditionBreakdown
    let inventoryDeducted = allocation.inventoryDeducted
    if (inventoryTracked && allocation.status !== 'Cancelled') {
      const deduction = deductInventory(nextInventory, allocationDetails.resource, allocationDetails.quantity)
      if (!deduction) return 'The requested quantity exceeds the available inventory.'
      nextInventory = deduction.inventory
      conditionBreakdown = deduction.conditionBreakdown
      inventoryDeducted = true
    } else if (inventoryTracked) {
      conditionBreakdown = {}
      inventoryDeducted = false
    }

    const updatedAllocation = {
      ...allocation,
      ...allocationDetails,
      inventoryTracked,
      inventoryDeducted,
      conditionBreakdown,
    }
    const nextAllocations = allocations.map((item) => (
      item.id === allocationId ? updatedAllocation : item
    ))
    saveAllocationState(nextAllocations, nextInventory)
    return ''
  }

  function updateAllocationStatus(allocationId, status) {
    if (!allocationStatuses.includes(status)) return 'Select a supported allocation status.'
    const allocation = allocations.find((item) => item.id === allocationId)
    if (!allocation) return 'This allocation could not be found. Refresh and try again.'

    let nextInventory = inventory
    let nextAllocation = { ...allocation, status }
    if (allocation.inventoryTracked && status === 'Cancelled' && allocation.inventoryDeducted) {
      nextInventory = restoreInventory(inventory, allocation.resource, allocation.conditionBreakdown)
      nextAllocation = { ...nextAllocation, inventoryDeducted: false, conditionBreakdown: {} }
    } else if (allocation.inventoryTracked
      && allocation.status === 'Cancelled'
      && status !== 'Cancelled'
      && !allocation.inventoryDeducted) {
      const deduction = deductInventory(inventory, allocation.resource, allocation.quantity)
      if (!deduction) return 'There is not enough available inventory to reactivate this allocation.'
      nextInventory = deduction.inventory
      nextAllocation = {
        ...nextAllocation,
        inventoryDeducted: true,
        conditionBreakdown: deduction.conditionBreakdown,
      }
    }

    const nextAllocations = allocations.map((item) => (
      item.id === allocationId ? nextAllocation : item
    ))
    return saveAllocationState(nextAllocations, nextInventory)
  }

  function addDonation(donation) {
    const id = `DON-${2482 + donations.length - initialDonations.length}`
    const today = new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date())

    setActivities((current) => [
      {
        id: `ACT-${donations.length + 1}`,
        description: `New donation received: ${donation.quantity} ${donation.resource.toLowerCase()}.`,
        timestamp: 'Just now',
        icon: 'donations',
      },
      ...current,
    ])
    setDonations((current) => [
      { ...donation, id, date: today },
      ...current,
    ])
    const existing = inventory.find((item) => item.resource === donation.resource)
    const nextInventory = existing
      ? inventory.map((item) => (
        item.resource === donation.resource
          ? {
              ...item,
              conditionQuantities: {
                ...item.conditionQuantities,
                [donation.condition]: (item.conditionQuantities[donation.condition] ?? 0) + donation.quantity,
              },
              updated: today,
            }
          : item
      ))
      : [...inventory, {
        resource: donation.resource,
        conditionQuantities: Object.fromEntries(
          inventoryConditions.map((condition) => [condition, condition === donation.condition ? donation.quantity : 0]),
        ),
        updated: today,
      }]
    saveAllocationState(allocations, nextInventory)
  }

  function selectSection(sectionId) {
    setActiveSection(sectionId)
    setMenuOpen(false)
  }

  function toggleNavigation() {
    if (window.matchMedia('(max-width: 760px)').matches) {
      setSidebarCollapsed(false)
      setMenuOpen((isOpen) => !isOpen)
      return
    }
    setSidebarCollapsed((isCollapsed) => !isCollapsed)
  }

  return (
    <div className={`ngo-dashboard${sidebarCollapsed ? ' ngo-dashboard--sidebar-collapsed' : ''}`}>
      {menuOpen && <button className="ngo-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`ngo-sidebar${menuOpen ? ' ngo-sidebar--open' : ''}`} aria-label="Dashboard sidebar">
        <div className="ngo-brand">
          <span className="ngo-brand__mark"><Icon name="snowflake" /></span>
          <span>WinterAid</span>
        </div>

        <button className="ngo-workspace" type="button" aria-label="Organization workspace">
          <span className="ngo-workspace__avatar">N</span>
          <span className="ngo-workspace__copy"><strong>Northstar Outreach</strong><small>NGO workspace</small></span>
          <span className="ngo-workspace__caret">⌄</span>
        </button>

        <p className="ngo-nav-label">WORKSPACE</p>
        <nav className="ngo-sidebar-nav" aria-label="Dashboard sections">
          {navigationItems.map((item) => (
            <button
              className={`ngo-nav-item${activeSection === item.id ? ' ngo-nav-item--active' : ''}`}
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-current={activeSection === item.id ? 'page' : undefined}
              onClick={() => selectSection(item.id)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.id === 'requests' && <span className="ngo-nav-count">{openShelterRequestCount}</span>}
            </button>
          ))}
        </nav>

        <div className="ngo-help-card">
          <span className="ngo-help-card__icon"><Icon name="support" /></span>
          <div><strong>Need Help?</strong><small>Contact our support team</small></div>
        </div>

        <div className="ngo-sidebar-bottom">
          <button className="ngo-home-link" type="button" onClick={onReturnHome}>
            <span aria-hidden="true">←</span> Return to homepage
          </button>
          <div className="ngo-sidebar-profile">
            <span className="ngo-profile-avatar">AR</span>
            <span><strong>Alex Rivera</strong><small>Operations lead</small></span>
            <span className="ngo-profile-menu" aria-hidden="true">···</span>
          </div>
        </div>
      </aside>

      <main className="ngo-main">
        <header className="ngo-topbar">
          <div className="ngo-topbar__left">
            <button
              className="ngo-icon-button ngo-menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={menuOpen || !sidebarCollapsed}
              onClick={toggleNavigation}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} />
            </button>
            <h1 className="ngo-topbar-title">{activeSection === 'overview' ? 'NGO Dashboard' : sectionTitles[activeSection]}</h1>
          </div>
          <div className="ngo-topbar__right">
            <DemoLabel />
            <button className="ngo-icon-button ngo-notification-button" type="button" aria-label="Notifications">
              <Icon name="bell" /><span />
            </button>
            <span className="ngo-topbar-divider" />
            <span className="ngo-profile-avatar ngo-profile-avatar--top">NO</span>
            <span className="ngo-topbar__org"><strong>Northstar Outreach</strong><small>Organization</small></span>
          </div>
        </header>

        <div className="ngo-content">
          {activeSection === 'overview' && (
            <OverviewSection
              inventory={inventory}
              donations={donations}
              totalDonated={totalDonated}
              activities={activities}
              onSelectSection={selectSection}
            />
          )}
          {activeSection !== 'overview' && (
            <>
              <div className="ngo-page-heading">
                <div>
                  <p className="ngo-eyebrow">OPERATIONS</p>
                  <h1>{sectionTitles[activeSection]}</h1>
                  <p className="ngo-page-description">Manage {sectionTitles[activeSection].toLowerCase()} for your organization.</p>
                </div>
                <DemoLabel />
              </div>

              <div className="ngo-demo-banner" role="note">
                <span className="ngo-demo-banner__icon"><Icon name="activity" /></span>
                <p><strong>Demo environment.</strong> All statistics and records on this dashboard are illustrative sample data and are not live operational information.</p>
              </div>

              {activeSection === 'donations' && <DonationSection inventory={inventory} donations={donations} onAddDonation={addDonation} />}
              {activeSection === 'inventory' && (
                <Panel title="Available inventory" description="Resource stock currently recorded in the demo workspace" action={<DemoLabel subtle />}>
                  <InventoryTable inventory={inventory} />
                </Panel>
              )}
              {activeSection === 'requests' && (
                <RequestsSection
                  requests={shelterRequests}
                  onCreateRequest={createShelterRequest}
                  onEditRequest={editShelterRequest}
                  onUpdateStatus={updateShelterRequestStatus}
                  storageError={shelterRequestStorageError}
                />
              )}
              {activeSection === 'allocations' && (
                <AllocationsSection
                  allocations={allocations}
                  inventory={inventory}
                  requests={shelterRequests}
                  storageError={allocationStorageError}
                  onCreateAllocation={createAllocation}
                  onEditAllocation={editAllocation}
                  onUpdateStatus={updateAllocationStatus}
                />
              )}
              {activeSection === 'deliveries' && <DeliveriesSection />}
            </>
          )}

          <footer className="ngo-footer">
            <span>WinterAid NGO Operations</span>
            <span><DemoLabel subtle /> Preview workspace · Not connected to live data</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default NGODashboard

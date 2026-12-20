
import { backend } from './amplify.js'

const resources = [
  'Blankets',
  'Jackets',
  'Sweaters',
  'Winter Kits',
]

const conditions = [
  'New',
  'Good',
  'Gently Used',
]

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

// Fetch donation history from the database

export async function fetchDonations() {
  const { data, error } = await backend
    .from('donations')
    .select('id, resource, quantity, condition, recorded_at')
    .order('recorded_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []).map((donation) => ({
    id: donation.id,
    resource: donation.resource,
    quantity: donation.quantity,
    condition: donation.condition,
    date: formatDate(donation.recorded_at),
    recordedAt: donation.recorded_at,
  }))
}

// Record a new donation

export async function recordDonation(donation) {
  const { resource, quantity, condition } = donation

  if (!resources.includes(resource)) {
    throw new Error('Invalid resource type.')
  }

  if (!conditions.includes(condition)) {
    throw new Error('Invalid resource condition.')
  }

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 2147483647
  ) {
    throw new Error('Enter a valid positive whole-number quantity.')
  }

  const { error } = await backend
    .from('donations')
    .insert({
      resource,
      quantity,
      condition,
    })

  if (error) {
    throw new Error(error.message)
  }
}

// Fetch real inventory quantities

export async function fetchInventory() {
  const { data, error } = await backend
    .from('inventory')
    .select('resource, condition, quantity, updated_at')

  if (error) {
    throw new Error(error.message)
  }

  const rows = data ?? []

  if (rows.length !== resources.length * conditions.length) {
    throw new Error('Inventory records are incomplete or unavailable.')
  }

  return resources.map((resource) => {
    const resourceRows = rows.filter(
      (row) => row.resource === resource
    )

    const latestUpdate = resourceRows.reduce(
      (latest, row) =>
        !latest ||
        new Date(row.updated_at) > new Date(latest)
          ? row.updated_at
          : latest,
      null
    )

    return {
      resource,
      conditionQuantities: Object.fromEntries(
        conditions.map((condition) => [
          condition,
          resourceRows.find(
            (row) => row.condition === condition
          )?.quantity ?? 0,
        ])
      ),
      updated: latestUpdate
        ? formatDate(latestUpdate)
        : 'Not updated',
    }
  })
}


const requestPriorities = [
    'Critical',
    'High',
    'Medium',
    'Low',
  ]
  
  const requestStatuses = [
    'Pending',
    'Under Review',
    'Approved',
    'Rejected',
  ]
  
  function prepareShelterRequest(request) {
    const shelter = String(request.shelter ?? '').trim()
    const deliveryAddress = String(
      request.deliveryAddress ?? ''
    ).trim()
    const notes = String(request.notes ?? '').trim()
  
    if (!shelter || shelter.length > 120) {
      throw new Error('Enter a valid shelter name.')
    }
  
    if (!resources.includes(request.resource)) {
      throw new Error('Invalid resource type.')
    }
  
    if (
      !Number.isInteger(request.quantity) ||
      request.quantity < 1 ||
      request.quantity > 2147483647
    ) {
      throw new Error('Enter a valid positive whole-number quantity.')
    }
  
    if (!requestPriorities.includes(request.priority)) {
      throw new Error('Invalid request priority.')
    }
  
    if (!deliveryAddress || deliveryAddress.length > 240) {
      throw new Error('Enter a valid delivery address.')
    }
  
    if (notes.length > 1000) {
      throw new Error('Notes cannot exceed 1000 characters.')
    }
  
    return {
      shelter,
      resource: request.resource,
      quantity: request.quantity,
      priority: request.priority,
      delivery_address: deliveryAddress,
      notes,
    }
  }
  
  export async function fetchShelterRequests() {
    const { data, error } = await backend
      .from('shelter_requests')
      .select(
        'id, shelter, resource, quantity, priority, status, delivery_address, notes, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
  
    if (error) {
      throw new Error(error.message)
    }
  
    return (data ?? []).map((request) => ({
      id: request.id,
      shelter: request.shelter,
      resource: request.resource,
      quantity: request.quantity,
      priority: request.priority,
      status: request.status,
      deliveryAddress: request.delivery_address,
      notes: request.notes,
      createdAt: request.created_at,
      updatedAt: request.updated_at,
    }))
  }
  
  export async function insertShelterRequest(request) {
    const payload = prepareShelterRequest(request)
  
    const { error } = await backend
      .from('shelter_requests')
      .insert(payload)
  
    if (error) {
      throw new Error(error.message)
    }
  }
  
  export async function updateShelterRequest(
    requestId,
    request
  ) {
    const payload = prepareShelterRequest(request)
  
    const { data, error } = await backend
      .from('shelter_requests')
      .update(payload)
      .eq('id', requestId)
      .select('id')
  
    if (error) {
      throw new Error(error.message)
    }
  
    if (data?.length !== 1) {
      throw new Error('Request not found or access denied.')
    }
  }
  
  export async function changeShelterRequestStatus(
    requestId,
    status
  ) {
    if (!requestStatuses.includes(status)) {
      throw new Error('Invalid request status.')
    }
  
    const { data, error } = await backend
      .from('shelter_requests')
      .update({ status })
      .eq('id', requestId)
      .select('id')
  
    if (error) {
      throw new Error(error.message)
    }
  
    if (data?.length !== 1) {
      throw new Error('Request not found or access denied.')
    }
  }
  

const editableAllocationStatuses = [
    'Pending',
    'Ready for Dispatch',
    'Cancelled',
  ]
  
  function prepareAllocationDetails(allocation) {
    const quantity = allocation.quantity
    const date = String(allocation.date ?? '').trim()
    const notes = String(allocation.notes ?? '').trim()
  
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 2147483647
    ) {
      throw new Error(
        'Enter a valid positive whole-number quantity.'
      )
    }
  
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Enter a valid allocation date.')
    }
  
    const parsedDate = new Date(`${date}T00:00:00Z`)
  
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      throw new Error('Enter a valid allocation date.')
    }
  
    if (notes.length > 1000) {
      throw new Error(
        'Allocation notes cannot exceed 1000 characters.'
      )
    }
  
    return {
      quantity,
      allocation_date: date,
      notes,
    }
  }
  

export async function fetchAllocations() {
    const { data, error } = await backend
      .from('allocations')
      .select(
        'id, request_id, resource, quantity, allocation_date, status, notes, inventory_tracked, inventory_deducted, condition_breakdown, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
  
    if (error) {
      throw new Error(error.message)
    }
  
    return (data ?? []).map((allocation) => ({
      id: allocation.id,
      requestId: allocation.request_id,
      resource: allocation.resource,
      quantity: allocation.quantity,
      date: allocation.allocation_date,
      status: allocation.status,
      notes: allocation.notes,
      inventoryTracked: allocation.inventory_tracked,
      inventoryDeducted: allocation.inventory_deducted,
      conditionBreakdown: allocation.condition_breakdown ?? {},
      createdAt: allocation.created_at,
      updatedAt: allocation.updated_at,
    }))
  }
  

export async function insertAllocation(allocation) {
    const requestId = String(allocation.requestId ?? '').trim()
    const resource = allocation.resource
  
    if (!requestId) {
      throw new Error('Select an approved shelter request.')
    }
  
    if (!resources.includes(resource)) {
      throw new Error('Invalid resource type.')
    }
  
    const details = prepareAllocationDetails(allocation)
  
    const payload = {
      request_id: requestId,
      resource,
      ...details,
    }
  
    const { error } = await backend
      .from('allocations')
      .insert(payload)
  
    if (error) {
      throw new Error(error.message)
    }
  }
  

export async function updateAllocation(allocationId, allocation) {
    if (!allocationId) {
      throw new Error('Invalid allocation ID.')
    }
  
    const payload = prepareAllocationDetails(allocation)
  
    const { data, error } = await backend
      .from('allocations')
      .update(payload)
      .eq('id', allocationId)
      .select('id')
  
    if (error) {
      throw new Error(error.message)
    }
  
    if (data?.length !== 1) {
      throw new Error(
        'Allocation not found or access denied.'
      )
    }
  }
  

export async function changeAllocationStatus(allocationId, status) {
    if (!allocationId) {
      throw new Error('Invalid allocation ID.')
    }
  
    if (!editableAllocationStatuses.includes(status)) {
      throw new Error(
        'Invalid or unsupported allocation status.'
      )
    }
  
    const { data, error } = await backend
      .from('allocations')
      .update({ status })
      .eq('id', allocationId)
      .select('id')
  
    if (error) {
      throw new Error(error.message)
    }
  
    if (data?.length !== 1) {
      throw new Error(
        'Allocation not found or access denied.'
      )
    }
  }
  

const validDeliveryStatuses = [
    'Pending',
    'Dispatched',
    'In Transit',
    'Delivered',
  ]
  
  const editableDeliveryStatuses = [
    'Dispatched',
    'In Transit',
    'Delivered',
  ]
  
  
  export async function fetchDeliveries() {
    const { data, error } = await backend
      .from('deliveries')
      .select(
        'id, allocation_id, status, timeline, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
  
    if (error) {
      throw new Error(error.message)
    }
  
    return (data ?? []).map((delivery) => {
      if (!validDeliveryStatuses.includes(delivery.status)) {
        throw new Error('Invalid delivery status received.')
      }
  
      if (!Array.isArray(delivery.timeline)) {
        throw new Error('Invalid delivery timeline received.')
      }
  
      return {
        id: delivery.id,
        allocationId: delivery.allocation_id,
        status: delivery.status,
        timeline: delivery.timeline,
        createdAt: delivery.created_at,
        updatedAt: delivery.updated_at,
      }
    })
  }
  
  
  export async function changeDeliveryStatus(deliveryId, status) {
    if (!deliveryId) {
      throw new Error('Invalid delivery ID.')
    }
  
    if (!editableDeliveryStatuses.includes(status)) {
      throw new Error('Invalid or unsupported delivery status.')
    }
  
    const { data, error } = await backend
      .from('deliveries')
      .update({ status })
      .eq('id', deliveryId)
      .select('id')
  
    if (error) {
      throw new Error(error.message)
    }
  
    if (data?.length !== 1) {
      throw new Error('Delivery not found or access denied.')
    }
  }
  export async function fetchActivityLogs() {
    const { data, error } = await backend
      .from('activity_logs')
      .select('id, description, activity_type, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
  
    if (error) {
      throw error
    }
  
    return (data ?? []).map((activity) => ({
      id: activity.id,
      description: activity.description,
      activityType: activity.activity_type,
      createdAt: activity.created_at,
    }))
  }
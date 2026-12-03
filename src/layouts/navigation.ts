export const navigationItems = [
  { id: 'cleaned_transactions.csv', label: 'cleaned_transactions.csv', to: '/?dataset=cleaned_transactions.csv', icon: 'data' },
  { id: 'sales_transactions.csv', label: 'sales_transactions.csv', to: '/?dataset=sales_transactions.csv', icon: 'data' },
  { id: 'customer_rfm_transactions.csv', label: 'customer_rfm_transactions.csv', to: '/?dataset=customer_rfm_transactions.csv', icon: 'data' },
  { id: 'customer_rfm.csv', label: 'customer_rfm.csv', to: '/?dataset=customer_rfm.csv', icon: 'data' },
] as const

export const defaultDatasetId = navigationItems[0].id


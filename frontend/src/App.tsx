import { useState, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FundStrategyConfig } from './types/simulation'
import { useSimulation } from './hooks/useSimulation'
import { ResultResampler } from './services/ResultResampler'

const DEFAULT_INITIAL_AMOUNT = 10000
const DEFAULT_TOPUP_AMOUNT = 500
const DEFAULT_TOPUP_FREQUENCY = 30
const DEFAULT_TIME_HORIZON = 20
const DEFAULT_INFLATION_RATE = 3

const MIN_FUNDS = 2

const UITF_ANNUAL_FEE = 1.5
const UITF_UPFRONT_FEE = 0

const FOREIGN_ANNUAL_FEE = 0.03
const FOREIGN_UPFRONT_FEE = 0.6

const resampler = new ResultResampler()

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(value)
}

const FUND_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
]

function App() {
  const [initialAmount, setInitialAmount] = useState(DEFAULT_INITIAL_AMOUNT)
  const [topupAmount, setTopupAmount] = useState(DEFAULT_TOPUP_AMOUNT)
  const [topupFrequencyDays, setTopupFrequencyDays] = useState(DEFAULT_TOPUP_FREQUENCY)
  const [timeHorizonYears, setTimeHorizonYears] = useState(DEFAULT_TIME_HORIZON)
  const [inflationRate, setInflationRate] = useState(DEFAULT_INFLATION_RATE)
  const [matchInflation, setMatchInflation] = useState(false)
  
  const [funds, setFunds] = useState<FundStrategyConfig[]>([
    { id: 'fund-1', name: 'PH UITF', fund_type: 'uitf', cagr: 10, annualFeeRate: UITF_ANNUAL_FEE, upfrontFeeRate: UITF_UPFRONT_FEE },
    { id: 'fund-2', name: 'Foreign', fund_type: 'foreign', cagr: 10, annualFeeRate: FOREIGN_ANNUAL_FEE, upfrontFeeRate: FOREIGN_UPFRONT_FEE },
  ])

  const addFund = () => {
    const newId = `fund-${Date.now()}`
    const type = funds.length % 2 === 0 ? 'uitf' : 'foreign'
    
    setFunds([...funds, {
      id: newId,
      name: `Fund ${funds.length + 1}`,
      fund_type: type,
      cagr: 10,
      annualFeeRate: type === 'uitf' ? UITF_ANNUAL_FEE : FOREIGN_ANNUAL_FEE,
      upfrontFeeRate: type === 'foreign' ? FOREIGN_UPFRONT_FEE : UITF_UPFRONT_FEE,
    }])
  }

  const removeFund = (id: string) => {
    if (funds.length <= MIN_FUNDS) return
    setFunds(funds.filter(f => f.id !== id))
  }

  const updateFund = (id: string, field: keyof FundStrategyConfig, value: any) => {
    setFunds(prevFunds => prevFunds.map(f => {
      if (f.id === id) {
        const updatedFund = { ...f, [field]: value }
        
        // Auto-update fees if fund type changed
        if (field === 'fund_type') {
          if (value === 'uitf') {
            updatedFund.annualFeeRate = UITF_ANNUAL_FEE
            updatedFund.upfrontFeeRate = UITF_UPFRONT_FEE
          } else {
            updatedFund.annualFeeRate = FOREIGN_ANNUAL_FEE
            updatedFund.upfrontFeeRate = FOREIGN_UPFRONT_FEE
          }
        }
        
        return updatedFund
      }
      return f
    }))
  }

  const { data, isLoading, error } = useSimulation(
    initialAmount,
    topupAmount,
    topupFrequencyDays,
    timeHorizonYears,
    funds,
    inflationRate,
    matchInflation
  )

  const chartData = useMemo(() => {
    if (!data) return []
    return resampler.formatForChart(data.paths, funds.map(f => f.name))
  }, [data, funds])

  const bindSliderAndInput = (
    label: string,
    id: string,
    value: number,
    onChange: (val: number) => void,
    min: number,
    max: number,
    step: number,
    unit: string,
    formatValue: (v: number) => string
  ) => (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
        step={step}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      />
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 h-2 bg-background rounded-lg appearance-none cursor-pointer accent-primary"
        />
        <span className="text-sm font-medium w-24 text-right">{formatValue(value)} {unit}</span>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Compound Interest Visualizer</h1>
          <p className="text-muted-foreground">Compare multiple investment paths with different fee structures</p>
        </header>

        {/* Controls Card */}
        <Card>
          <CardHeader>
            <CardTitle>Simulation Parameters</CardTitle>
            <CardDescription>Adjust the parameters to see how they affect your returns</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {bindSliderAndInput(
                'Initial Amount',
                'initialAmount',
                initialAmount,
                setInitialAmount,
                1000,
                1000000,
                1000,
                '',
                (v) => formatCurrency(v)
              )}

              {bindSliderAndInput(
                'Top-up Amount',
                'topupAmount',
                topupAmount,
                setTopupAmount,
                0,
                10000,
                100,
                '',
                (v) => formatCurrency(v)
              )}

              <div className="space-y-2">
                <label htmlFor="topupFrequency" className="text-sm font-medium">
                  Top-up Frequency
                </label>
                <select
                  id="topupFrequency"
                  value={topupFrequencyDays}
                  onChange={(e) => setTopupFrequencyDays(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value={1}>Daily</option>
                  <option value={7}>Weekly</option>
                  <option value={30}>Monthly</option>
                  <option value={90}>Quarterly</option>
                  <option value={180}>Bi-annually</option>
                  <option value={365}>Yearly</option>
                </select>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    Every {topupFrequencyDays} days
                  </span>
                </div>
              </div>

              {bindSliderAndInput(
                'Time Horizon',
                'timeHorizon',
                timeHorizonYears,
                setTimeHorizonYears,
                1,
                100,
                1,
                'years',
                (v) => v.toString()
              )}

              {bindSliderAndInput(
                'Inflation Rate',
                'inflationRate',
                inflationRate,
                setInflationRate,
                0,
                20,
                0.1,
                '%',
                (v) => v.toFixed(1)
              )}

              <div className="flex flex-col justify-center space-y-2 pt-6">
                <div className="flex items-center space-x-2">
                  <input
                    id="matchInflation"
                    type="checkbox"
                    checked={matchInflation}
                    onChange={(e) => setMatchInflation(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <label htmlFor="matchInflation" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Contribution Escalator
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Escalate top-ups annually by inflation and normalize results to purchasing power.
                </p>
              </div>
            </div>

            {/* Fund Configuration Section */}
            <div className="border-t pt-6 mt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Fund Strategies</h3>
                <button
                  onClick={addFund}
                  className="px-3 py-1 text-sm bg-primary text-primary-foreground rounded-md hover:opacity-90"
                >
                  + Add Fund
                </button>
              </div>
              
              <div className="space-y-4">
                {funds.map((fund) => (
                  <div key={fund.id} className="relative p-4 border rounded-lg bg-muted/30">
                    <button
                      onClick={() => removeFund(fund.id)}
                      disabled={funds.length <= MIN_FUNDS}
                      className="absolute top-2 right-2 text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
                      title={funds.length <= MIN_FUNDS ? "Must have at least 2 funds" : "Remove fund"}
                    >
                      Remove
                    </button>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Fund Name</label>
                        <input
                          type="text"
                          value={fund.name}
                          onChange={(e) => updateFund(fund.id, 'name', e.target.value)}
                          className="w-full mt-1 rounded-md border border-input bg-background px-3 py-1 text-sm"
                        />
                      </div>
                      
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Fund Type</label>
                        <select
                          value={fund.fund_type}
                          onChange={(e) => updateFund(fund.id, 'fund_type', e.target.value as 'uitf' | 'foreign')}
                          className="w-full mt-1 rounded-md border border-input bg-background px-3 py-1 text-sm"
                        >
                          <option value="uitf">PH UITF</option>
                          <option value="foreign">Foreign</option>
                        </select>
                      </div>

                      <div className="md:col-span-1 space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Expected CAGR (%)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min="1"
                            max="30"
                            step="0.5"
                            value={fund.cagr}
                            onChange={(e) => updateFund(fund.id, 'cagr', parseFloat(e.target.value))}
                            className="flex-1 h-2 bg-background rounded-lg appearance-none cursor-pointer accent-primary"
                          />
                          <input
                            type="number"
                            min="1"
                            max="30"
                            step="0.5"
                            value={fund.cagr}
                            onChange={(e) => updateFund(fund.id, 'cagr', parseFloat(e.target.value))}
                            className="w-16 rounded-md border border-input bg-background px-2 py-0.5 text-xs"
                          />
                        </div>
                      </div>
                      
                      {(['foreign'].includes(fund.fund_type)) && (
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Upfront Fee (%)</label>
                          <input
                            type="number"
                            step={0.1}
                            min={0}
                            max={5}
                            value={fund.upfrontFeeRate}
                            onChange={(e) => updateFund(fund.id, 'upfrontFeeRate', parseFloat(e.target.value))}
                            className="w-full mt-1 rounded-md border border-input bg-background px-3 py-1 text-sm"
                          />
                        </div>
                      )}
                      
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Annual Fee (%)</label>
                        <input
                          type="number"
                          step={0.01}
                          min={0}
                          max={5}
                          value={fund.annualFeeRate}
                          onChange={(e) => updateFund(fund.id, 'annualFeeRate', parseFloat(e.target.value))}
                          className="w-full mt-1 rounded-md border border-input bg-background px-3 py-1 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {data && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {funds.map((fund, index) => {
                const summaryKey = `summary_${index}`
                const summary = data.summaries[summaryKey]
                if (!summary) return null
                
                return (
                  <Card key={fund.id}>
                    <CardHeader>
                      <CardTitle className="text-blue-600">
                        {fund.name}
                      </CardTitle>
                      <CardDescription>
                        {fund.fund_type.toUpperCase()} - {fund.cagr}% CAGR - {fund.annualFeeRate.toFixed(2)}% annual fee
                        {fund.upfrontFeeRate > 0 && ` + ${fund.upfrontFeeRate.toFixed(2)}% upfront`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="p-3 bg-muted rounded-lg">
                          <div className="text-xs text-muted-foreground">Final Value</div>
                          <div className="font-bold">{formatCurrency(summary.final_value)}</div>
                        </div>
                        <div className="p-3 bg-muted rounded-lg border-2 border-primary/20">
                          <div className="text-xs text-primary font-semibold">Purchasing Power</div>
                          <div className="font-bold text-primary">{formatCurrency(summary.purchasing_power)}</div>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <div className="text-xs text-muted-foreground">Net CAGR</div>
                          <div className="font-bold">{(summary.net_cagr * 100).toFixed(2)}%</div>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <div className="text-xs text-muted-foreground">Gains</div>
                          <div className="font-bold text-green-600">{formatCurrency(summary.total_gains)}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Comparison Chart */}
            {chartData.length > 0 && (
              <Card className="min-h-[400px]">
                <CardHeader>
                  <CardTitle>Account Value Comparison</CardTitle>
                  <CardDescription>{timeHorizonYears} year investment horizon</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                      <Legend />
                      {funds.flatMap((fund, index) => [
                        <Line
                          key={`${fund.id}-nominal`}
                          type="monotone"
                          dataKey={fund.name}
                          name={`${fund.name} (Nominal)`}
                          stroke={FUND_COLORS[index % FUND_COLORS.length]}
                          strokeWidth={2}
                          dot={false}
                        />,
                        <Line
                          key={`${fund.id}-real`}
                          type="monotone"
                          dataKey={`${fund.name} (Real)`}
                          name={`${fund.name} (Real Purchasing Power)`}
                          stroke={FUND_COLORS[index % FUND_COLORS.length]}
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={false}
                        />
                      ])}
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {isLoading && (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Calculating...</p>
          </div>
        )}
        {error && (
          <div className="text-center py-4 bg-destructive/10 text-destructive rounded-lg">
            Error: {(error as Error).message}
          </div>
        )}
      </div>
    </div>
  )
}

export default App

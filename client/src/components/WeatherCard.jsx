import { useEffect, useState } from 'react';
import api, { apiErrorMessage } from '../api';

export default function WeatherCard({ event, onEventUpdated }) {
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [weatherRefresh, setWeatherRefresh] = useState(0);
  const [advice, setAdvice] = useState(event.weatherAdvice || null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState('');
  const [checklistError, setChecklistError] = useState('');
  const [addedItems, setAddedItems] = useState([]);
  const [draft, setDraft] = useState({ date: dateInputValue(event.date), location: event.location || '' });
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  useEffect(() => {
    setAdvice(event.weatherAdvice || null);
  }, [event.weatherAdvice]);

  useEffect(() => {
    setDraft({ date: dateInputValue(event.date), location: event.location || '' });
  }, [event.date, event.location]);

  useEffect(() => {
    if (!event.date || !event.location?.trim()) {
      setWeather(null);
      setWeatherError('');
      setWeatherLoading(false);
      return undefined;
    }
    let active = true;
    setWeather(null);
    setWeatherLoading(true);
    setWeatherError('');
    api.get(`/events/${event._id}/weather`)
      .then(({ data }) => { if (active) setWeather(data); })
      .catch((error) => { if (active) setWeatherError(apiErrorMessage(error, 'Unable to load weather.')); })
      .finally(() => { if (active) setWeatherLoading(false); });
    return () => { active = false; };
  }, [event._id, event.date, event.location, weatherRefresh]);

  const saveDetails = async (submitEvent) => {
    submitEvent.preventDefault();
    setSavingDetails(true);
    setDetailsError('');
    try {
      const { data } = await api.put(`/events/${event._id}`, eventPayload({ ...event, date: draft.date || undefined, location: draft.location.trim() }));
      onEventUpdated(data);
    } catch (error) {
      setDetailsError(apiErrorMessage(error, 'Unable to update the event date and location.'));
    } finally {
      setSavingDetails(false);
    }
  };

  const requestAdvice = async () => {
    setAdviceLoading(true);
    setAdviceError('');
    setChecklistError('');
    try {
      const { data } = await api.post(`/events/${event._id}/weather-advice`);
      setAdvice(data);
      onEventUpdated({ ...event, weatherAdvice: data });
    } catch (error) {
      setAdviceError(apiErrorMessage(error, 'Unable to generate weather advice.'));
    } finally {
      setAdviceLoading(false);
    }
  };

  const addChecklistItem = async (task) => {
    const checklist = [...(event.checklist || []), { task, done: false }];
    setChecklistError('');
    try {
      const { data } = await api.put(`/events/${event._id}`, eventPayload({ ...event, checklist }));
      onEventUpdated(data);
      setAddedItems((current) => [...current, task]);
    } catch (error) {
      setChecklistError(apiErrorMessage(error, 'Unable to add this checklist item.'));
    }
  };

  const hasMissingDetails = !event.date || !event.location?.trim();

  return <section className="weather-card content-panel" aria-labelledby="weather-heading">
    <div className="weather-heading-row">
      <div><p className="eyebrow">WEATHER-AWARE PLAN</p><h2 id="weather-heading">Weather outlook</h2></div>
      {weather && <span className={`weather-mode mode-${weather.mode}`}>{weather.mode === 'forecast' ? 'Forecast' : 'Seasonal estimate (approximate)'}</span>}
    </div>

    {hasMissingDetails ? <div className="weather-empty">
      <p>Add an event date and location to check the weather and prepare a backup plan.</p>
      <form className="weather-details-form" onSubmit={saveDetails}>
        <label>Event date<input type="date" required value={draft.date} onChange={(change) => setDraft({ ...draft, date: change.target.value })} /></label>
        <label>Location<input required value={draft.location} placeholder="City, State" onChange={(change) => setDraft({ ...draft, location: change.target.value })} /></label>
        {detailsError && <p className="error" role="alert">{detailsError}</p>}
        <button className="secondary-button" disabled={savingDetails}>{savingDetails ? 'Saving...' : 'Save date and location'}</button>
      </form>
    </div> : weatherLoading ? <p className="muted" role="status">Loading weather outlook...</p> : weatherError ? <div className="weather-empty"><p className="error" role="alert">{weatherError}</p><button className="secondary-button" onClick={() => setWeatherRefresh((value) => value + 1)}>Try again</button></div> : weather ? <>
      <div className="weather-summary">
        <span className="weather-emoji" aria-hidden="true">{weather.day.emoji}</span>
        <div><strong>{weather.location.name}</strong><span>{formatDate(weather.day.date)} · {weather.day.description}</span></div>
        <button className="link-button weather-refresh" onClick={() => setWeatherRefresh((value) => value + 1)}>Refresh</button>
      </div>
      <div className="weather-metrics">
        <div><span>Temperature</span><strong>{formatValue(weather.day.tempMin, '°')} to {formatValue(weather.day.tempMax, '°')}</strong></div>
        <div><span>Rain chance</span><strong>{formatValue(weather.day.rainChance, '%')}</strong></div>
        <div><span>Rainfall</span><strong>{formatValue(weather.day.rainMm, ' mm')}</strong></div>
        <div><span>Wind</span><strong>{formatValue(weather.day.windMax, ' km/h')}</strong></div>
        <div><span>UV index</span><strong>{formatValue(weather.day.uvMax, '')}</strong></div>
      </div>
      <div className="weather-flags"><strong>Overall risk: <span className="risk-label">{weather.riskLevel}</span></strong><div>{weather.flags.length ? weather.flags.map((flag) => <span className="weather-flag" key={flag}>{flag === 'uv' ? 'UV' : flag}</span>) : <span className="muted">No elevated weather flags</span>}</div></div>
    </> : <p className="muted">Weather data is not available yet.</p>}

    <div className="weather-advice-actions">
      <button className="primary-button" onClick={requestAdvice} disabled={adviceLoading || hasMissingDetails}>{adviceLoading ? 'Generating backup plan...' : advice ? 'Regenerate' : 'Get AI backup plan'}</button>
      {adviceError && <p className="error" role="alert">{adviceError}</p>}
    </div>

    {!advice && !adviceLoading && !hasMissingDetails && <p className="muted weather-advice-empty">No backup plan has been generated yet.</p>}
    {advice && <div className="weather-advice">
      <div className="weather-advice-title"><h3>Backup plan <span className={`advice-risk risk-${advice.riskLevel}`}>{advice.riskLevel} risk</span></h3><span className="muted">Generated {formatDateTime(advice.generatedAt)}{advice.mode === 'seasonal-estimate' ? ' · approximate seasonal estimate' : ''}</span></div>
      <p className="weather-advice-summary">{advice.summary}</p>
      <div className="weather-advice-grid">
        <div><h4>Risks</h4>{advice.risks.length ? <ul>{advice.risks.map((risk, index) => <li key={`${risk}-${index}`}>{risk}</li>)}</ul> : <p className="muted">No specific risks listed.</p>}</div>
        <div><h4>Backup plan</h4><p>{advice.backupPlan}</p></div>
      </div>
      {advice.timingSuggestions.length > 0 && <div className="weather-advice-section"><h4>Timing suggestions</h4>{advice.timingSuggestions.map((item, index) => <div className="timing-suggestion" key={`${item.original}-${index}`}><strong>{item.original} → {item.suggested}</strong><span>{item.reason}</span></div>)}</div>}
      {advice.checklistAdditions.length > 0 && <div className="weather-advice-section"><h4>Suggested checklist additions</h4>{checklistError && <p className="error" role="alert">{checklistError}</p>}{advice.checklistAdditions.map((task, index) => {
        const alreadyExists = (event.checklist || []).some((item) => item.task.trim().toLowerCase() === task.trim().toLowerCase());
        const added = alreadyExists || addedItems.includes(task);
        return <div className="weather-checklist-addition" key={`${task}-${index}`}><span>{task}</span><button className="secondary-button" disabled={added} onClick={() => addChecklistItem(task)}>{added ? 'Added' : 'Add to checklist'}</button></div>;
      })}</div>}
    </div>}
  </section>;
}

function dateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'time unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function formatValue(value, suffix) {
  return value === null || value === undefined ? 'N/A' : `${value}${suffix}`;
}

function eventPayload(event) {
  return { title: event.title, description: event.description, date: event.date, location: event.location, budget: event.budget, guestCount: event.guestCount, templateId: event.templateId, agenda: event.agenda, checklist: event.checklist, budgetSplit: event.budgetSplit };
}
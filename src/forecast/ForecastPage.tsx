import React from 'react';
import Shell from '../prequeue/Shell';
import ForecastView from './ForecastView';

const ForecastPage: React.FC = () => (
  <Shell wide title="Demand forecast" intro="How busy each branch is likely to be, and how many tellers that takes.">
    <ForecastView />
  </Shell>
);

export default ForecastPage;

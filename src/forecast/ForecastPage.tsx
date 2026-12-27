import React from 'react';
import Shell from '../prequeue/Shell';
import ForecastView from './ForecastView';

const ForecastPage: React.FC = () => (
  <Shell title="Demand forecast">
    <ForecastView />
  </Shell>
);

export default ForecastPage;

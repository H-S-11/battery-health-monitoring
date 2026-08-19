# BatteryLife AI

ML-powered **Li-ion battery health monitoring and RUL prediction** platform. Upload battery cycle data to predict Remaining Useful Life (RUL), identify batteries nearing End-of-Life, and generate maintenance recommendations.

### Features

* CSV upload and validation
* RUL prediction and SOH monitoring
* Healthy / Watch / Near-EOL classification
* Battery degradation analysis
* Maintenance recommendations
* Interactive monitoring dashboard

### Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Recharts
**Backend:** FastAPI, Python, Pandas, Scikit-learn
**ML:** Random Forest, SVR, Gradient Boosting

### Workflow

`CSV Upload → Feature Engineering → ML Prediction → Battery Risk Analysis → Health Report`

Built using NASA-style Li-ion battery cycling data.

The system will validate the file, send it to the backend, run the feature engineering pipeline, generate predictions, and show the analysis report.

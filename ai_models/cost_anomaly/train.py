from sklearn.ensemble import IsolationForest
import pickle


def train_cost_model(data):
    model = IsolationForest(contamination=0.05, random_state=42)
    model.fit(data)
    return model


def save_model(model, path='saved_models/cost_anomaly.pkl'):
    with open(path,'wb') as f:
        pickle.dump(model,f)

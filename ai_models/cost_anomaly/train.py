from sklearn.ensemble import IsolationForest


def train_cost_model(data):
    model = IsolationForest(contamination=0.05)
    model.fit(data)
    return model

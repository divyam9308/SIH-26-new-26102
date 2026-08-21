from fastapi import APIRouter

router = APIRouter(prefix='/prediction', tags=['prediction'])

@router.get('/project/{project_id}')
def predict_project_risk(project_id: str):
    return {
        'project_id': project_id,
        'risk_score': 78,
        'risk_level': 'HIGH',
        'factors': [
            'Cost deviation detected',
            'Delay probability above threshold'
        ]
    }

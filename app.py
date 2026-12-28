import os
from flask import Flask, jsonify
from flask_cors import CORS
from backend.seed import initialize_database
from backend.routes import api
from backend.database import DB_PATH
from backend.recommender import init_table

def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = os.environ.get("SECRET_KEY", "mca-rbac-dynamic-menu-secret-key-2026")
    
    # Configure CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Initialize DB if not present
    if not os.path.exists(DB_PATH):
        initialize_database()

    init_table()  # also upgrades an existing database

    # Register blueprints
    app.register_blueprint(api)

    @app.route('/api/health', methods=['GET'])
    def health():
        return jsonify({
            "status": "online",
            "service": "Dynamic Menu RBAC Backend",
            "version": "1.0.0",
            "database": "SQLite"
        })

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"success": False, "error": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"success": False, "error": "Internal server error"}), 500

    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('FLASK_PORT', 5001))
    print(f"Starting Flask RBAC server on http://127.0.0.1:{port}")
    app.run(host='127.0.0.1', port=port, debug=False)

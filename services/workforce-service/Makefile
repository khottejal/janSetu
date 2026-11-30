build-WorkforceFunction:
	mvn -q -DskipTests package
	cp target/workforce-service-1.0.0.jar "$(ARTIFACTS_DIR)/app.jar"
	tr -d '\r' < run.sh > "$(ARTIFACTS_DIR)/run.sh"
	chmod +x "$(ARTIFACTS_DIR)/run.sh"

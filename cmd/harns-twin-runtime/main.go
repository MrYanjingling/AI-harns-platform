package main

import (
	"log"
	"os"

	"harns-platform/cmd/harns-twin-runtime/app"
)

func main() {
	cmd := app.NewRuntimeCmd()
	if err := cmd.Execute(); err != nil {
		log.Printf("harns-twin-runtime exited with error: %v", err)
		os.Exit(1)
	}
}
